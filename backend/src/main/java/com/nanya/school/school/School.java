package com.nanya.school.school;

import com.nanya.school.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

/** Établissement hébergé sur la plateforme. Chaque donnée métier lui est rattachée (colonne school_id). */
@Entity
@Table(name = "schools")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class School extends BaseEntity {

    @Column(nullable = false)
    private String name;

    /** Identifiant court utilisé dans les liens publics (ex. /inscription/espoir). Non modifiable. */
    @Column(nullable = false, unique = true, updatable = false)
    private String code;

    private String city;

    private String address;

    private String phone;

    private String email;

    /** Devise des frais de scolarité (ex. FCFA). */
    @Column(nullable = false)
    @Builder.Default
    private String currency = "FCFA";

    /** Domaine des adresses générées pour les comptes élèves (ex. eleve.espoir.school). */
    @Column(nullable = false)
    private String studentEmailDomain;

    /** Une école désactivée n'est plus accessible (connexion et inscription en ligne refusées). */
    @Builder.Default
    private boolean active = true;
}
