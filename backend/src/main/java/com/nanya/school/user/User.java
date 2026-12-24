package com.nanya.school.user;

import com.nanya.school.catalog.Level;
import com.nanya.school.common.TenantEntity;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.time.LocalDate;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User extends TenantEntity implements UserDetails {

    @Column(nullable = false)
    private String firstName;

    @Column(nullable = false)
    private String lastName;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    private String phone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Builder.Default
    private boolean enabled = true;

    /** Élève uniquement : date de naissance. */
    private LocalDate birthDate;

    /** Élève uniquement : niveau scolaire actuel (CP1 ... Terminale). */
    @ManyToOne
    @JoinColumn(name = "level_id")
    private Level level;

    /** Lycéen uniquement : A4, C, D ou CD (voir {@link com.nanya.school.catalog.Series}). */
    private String series;

    /** Élève uniquement : classe (ex. « 6e A ») de l'année en cours. */
    @ManyToOne
    @JoinColumn(name = "school_class_id")
    private com.nanya.school.schoollife.SchoolClass schoolClass;

    /** Parent uniquement : enfants suivis. */
    @ManyToMany
    @JoinTable(name = "parent_children",
            joinColumns = @JoinColumn(name = "parent_id"),
            inverseJoinColumns = @JoinColumn(name = "child_id"))
    @Builder.Default
    private Set<User> children = new HashSet<>();

    /** Élève uniquement : parents rattachés. */
    @ManyToMany(mappedBy = "children")
    @Builder.Default
    private Set<User> parents = new HashSet<>();

    /** Un changement de niveau efface une série qui n'existe pas dans le nouveau niveau. */
    public void setLevel(Level level) {
        this.level = level;
        if (series != null && !com.nanya.school.catalog.Series.of(level).contains(series)) {
            series = null;
        }
    }

    public String getFullName() {
        return firstName + " " + lastName;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isEnabled() {
        return enabled;
    }
}
