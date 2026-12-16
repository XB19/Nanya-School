package com.nanya.school.sync;

import com.nanya.school.common.BaseEntity;
import com.nanya.school.common.TenantEntity;
import com.nanya.school.sync.dto.SyncRecord;
import jakarta.persistence.*;
import jakarta.persistence.metamodel.EntityType;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JavaType;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Convertit une donnée en {@link SyncRecord} et inversement, quelle que soit l'entité : les champs simples
 * sont copiés tels quels, les liens vers d'autres données ({@code @ManyToOne}, {@code @ManyToMany}) sont
 * transmis par identifiant (identiques sur tous les serveurs, voir {@link NodeIdGenerator}). Les collections
 * « inverses » ({@code mappedBy}) ne sont pas transmises : chaque élément l'est séparément.
 */
@Component
public class EntityCodec {

    enum Kind { BASIC, REF, REFS, ELEMENTS }

    record FieldInfo(Field field, Kind kind, Class<?> target, boolean nullable, JavaType type) {
        String name() {
            return field.getName();
        }
    }

    private final JsonMapper json;
    private final PersistenceUnitUtil unitUtil;
    private final Map<String, Class<?>> types = new HashMap<>();
    private final Map<Class<?>, List<FieldInfo>> fieldsByClass = new ConcurrentHashMap<>();

    public EntityCodec(JsonMapper json, EntityManagerFactory emf) {
        this.json = json;
        this.unitUtil = emf.getPersistenceUnitUtil();
        for (EntityType<?> t : emf.getMetamodel().getEntities()) {
            if (SyncableTypes.isSyncable(t.getJavaType())) types.put(SyncableTypes.nameOf(t.getJavaType()), t.getJavaType());
        }
    }

    /** Classe désignée par un enregistrement reçu (seules les entités métier sont acceptées). */
    public Class<?> typeOf(String name) {
        Class<?> c = types.get(name);
        if (c == null) throw new IllegalArgumentException("Type de donnée inconnu : " + name);
        return c;
    }

    public Collection<Class<?>> allTypes() {
        return types.values();
    }

    // ------------------------------------------------------------------ Export

    public SyncRecord toRecord(BaseEntity entity) {
        Class<?> cls = SyncableTypes.entityClass(entity.getClass());
        ObjectNode data = json.createObjectNode();
        for (FieldInfo f : fields(cls)) {
            Object value = read(f.field(), entity);
            switch (f.kind()) {
                case BASIC, ELEMENTS -> data.set(f.name(), json.valueToTree(value));
                case REF -> {
                    if (value == null) data.putNull(f.name());
                    else data.put(f.name(), (Long) unitUtil.getIdentifier(value));
                }
                case REFS -> {
                    ArrayNode ids = data.putArray(f.name());
                    if (value != null) for (Object o : (Collection<?>) value) ids.add((Long) unitUtil.getIdentifier(o));
                }
            }
        }
        return new SyncRecord(cls.getSimpleName(), entity.getId(), schoolIdOf(entity), false, data);
    }

    public static Long schoolIdOf(BaseEntity e) {
        if (e instanceof TenantEntity t) return t.getSchoolId();
        if (e instanceof com.nanya.school.school.School s) return s.getId();
        return null;
    }

    // ------------------------------------------------------------------ Import

    List<FieldInfo> fields(Class<?> cls) {
        return fieldsByClass.computeIfAbsent(cls, this::inspect);
    }

    Object newInstance(Class<?> cls) {
        try {
            var ctor = cls.getDeclaredConstructor();
            ctor.setAccessible(true);
            return ctor.newInstance();
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("Impossible de créer " + cls.getSimpleName(), e);
        }
    }

    /** Copie les champs simples et les collections d'éléments reçus dans l'entité. */
    void writeBasics(Object entity, JsonNode data) {
        for (FieldInfo f : fields(SyncableTypes.entityClass(entity.getClass()))) {
            if (!data.has(f.name())) continue;
            JsonNode node = data.get(f.name());
            if (f.kind() == Kind.BASIC) {
                write(f.field(), entity, node.isNull() ? defaultFor(f.field().getType()) : json.treeToValue(node, f.type()));
            } else if (f.kind() == Kind.ELEMENTS) {
                Collection<Object> incoming = node.isNull() ? List.of() : json.treeToValue(node, f.type());
                @SuppressWarnings("unchecked")
                Collection<Object> current = (Collection<Object>) read(f.field(), entity);
                if (current == null) {
                    write(f.field(), entity, incoming instanceof Set ? new HashSet<>(incoming) : new ArrayList<>(incoming));
                } else {
                    current.clear();
                    current.addAll(incoming);
                }
            }
        }
    }

    static Object read(Field f, Object target) {
        try {
            return f.get(target);
        } catch (IllegalAccessException e) {
            throw new IllegalStateException(e);
        }
    }

    static void write(Field f, Object target, Object value) {
        try {
            f.set(target, value);
        } catch (IllegalAccessException e) {
            throw new IllegalStateException(e);
        }
    }

    private static Object defaultFor(Class<?> type) {
        if (!type.isPrimitive()) return null;
        if (type == boolean.class) return false;
        if (type == double.class) return 0d;
        if (type == float.class) return 0f;
        if (type == long.class) return 0L;
        if (type == char.class) return '\0';
        return type == int.class ? 0 : type == short.class ? (short) 0 : (byte) 0;
    }

    private List<FieldInfo> inspect(Class<?> cls) {
        List<FieldInfo> out = new ArrayList<>();
        for (Class<?> c = cls; c != null && c != Object.class; c = c.getSuperclass()) {
            for (Field f : c.getDeclaredFields()) {
                int m = f.getModifiers();
                if (Modifier.isStatic(m) || Modifier.isTransient(m) || f.isSynthetic()
                        || f.isAnnotationPresent(Transient.class) || f.isAnnotationPresent(Id.class)) continue;
                f.setAccessible(true);
                FieldInfo info = describe(f);
                if (info != null) out.add(info);
            }
        }
        return List.copyOf(out);
    }

    private FieldInfo describe(Field f) {
        ManyToOne m2o = f.getAnnotation(ManyToOne.class);
        OneToOne o2o = f.getAnnotation(OneToOne.class);
        JoinColumn jc = f.getAnnotation(JoinColumn.class);
        if (m2o != null || o2o != null) {
            if (o2o != null && !o2o.mappedBy().isEmpty()) return null;
            boolean nullable = (m2o != null ? m2o.optional() : o2o.optional()) && (jc == null || jc.nullable());
            return new FieldInfo(f, Kind.REF, f.getType(), nullable, null);
        }
        ManyToMany m2m = f.getAnnotation(ManyToMany.class);
        if (m2m != null) {
            if (!m2m.mappedBy().isEmpty()) return null;
            return new FieldInfo(f, Kind.REFS, elementType(f), true, null);
        }
        OneToMany o2m = f.getAnnotation(OneToMany.class);
        if (o2m != null) {
            if (!o2m.mappedBy().isEmpty()) return null;
            throw new IllegalStateException("Relation @OneToMany sans mappedBy non prise en charge : " + f);
        }
        JavaType type = json.getTypeFactory().constructType(f.getGenericType());
        if (f.isAnnotationPresent(ElementCollection.class)) return new FieldInfo(f, Kind.ELEMENTS, null, true, type);
        return new FieldInfo(f, Kind.BASIC, null, true, type);
    }

    private static Class<?> elementType(Field f) {
        var generic = (java.lang.reflect.ParameterizedType) f.getGenericType();
        return (Class<?>) generic.getActualTypeArguments()[0];
    }
}
