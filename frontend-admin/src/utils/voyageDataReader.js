/**
 * Utilitaire pour lire les données du voyage actuel avant démarrage
 */

/**
 * Lit et formate les données du voyage actuel avant démarrage
 * @param {Array} voyages - Liste de tous les voyages
 * @param {Array} livraisons - Liste de toutes les livraisons
 * @param {string} chauffeurId - ID du chauffeur connecté
 * @returns {Object} Données formatées du voyage actuel
 */
export const lireVoyageActuelAvantDemarrage = (voyages, livraisons, chauffeurId) => {
    // Trouver le voyage EN_ATTENTE du chauffeur
    // Trouver tous les voyages EN_ATTENTE du chauffeur
    const voyagesEnAttente = voyages.filter(v => {
        const chauffeurUserId = v.chauffeur?.utilisateur?._id || v.chauffeur?.utilisateur;
        return chauffeurUserId === chauffeurId && v.statut === 'EN_ATTENTE';
    });

    // Prendre celui avec la date de départ la plus proche (le tableau est trié par date croissante)
    const voyageActuel = voyagesEnAttente.sort((a, b) => new Date(a.date_depart) - new Date(b.date_depart))[0];

    if (!voyageActuel) {
        return {
            hasVoyage: false,
            message: "Aucun voyage en attente de démarrage"
        };
    }

    // Récupérer les livraisons de ce voyage
    const livraisonsVoyage = livraisons.filter(l => {
        const voyageId = l.voyage?._id || l.voyage;
        return voyageId && voyageId.toString() === voyageActuel._id.toString();
    });

    // Calculer les statistiques
    const stats = {
        totalLivraisons: livraisonsVoyage.length,
        livraisonsEnAttente: livraisonsVoyage.filter(l => l.statut === 'EN_ATTENTE').length,
        livraisonsAnnulees: livraisonsVoyage.filter(l => l.statut === 'ANNULEE').length,
        pointsDeVenteUniques: [...new Set(livraisonsVoyage.map(l => l.commande?.pointDeVente?._id))].length
    };

    // Grouper les livraisons par point de vente
    const livraisonsParPointDeVente = grouperLivraisonsParPointDeVente(livraisonsVoyage);

    // Calculer le nombre total de produits
    const totalProduits = livraisonsVoyage.reduce((total, livraison) => {
        return total + (livraison.produits?.length || 0);
    }, 0);

    return {
        hasVoyage: true,
        voyage: {
            id: voyageActuel._id,
            statut: voyageActuel.statut,
            dateDepart: voyageActuel.date_depart,
            dateArriveePrevu: voyageActuel.date_arrivee_prevue,
            camion: {
                id: voyageActuel.camion?._id,
                immatriculation: voyageActuel.camion?.immatriculation,
                modele: voyageActuel.camion?.modele
            },
            chauffeur: {
                id: voyageActuel.chauffeur?._id,
                nom: voyageActuel.chauffeur?.nom,
                prenom: voyageActuel.chauffeur?.prenom,
                telephone: voyageActuel.chauffeur?.telephone
            }
        },
        livraisons: livraisonsVoyage,
        livraisonsParPointDeVente,
        statistiques: stats,
        totalProduits,
        peutDemarrer: stats.livraisonsEnAttente > 0, // Peut démarrer s'il y a des livraisons non annulées
        validations: validerVoyageAvantDemarrage(voyageActuel, livraisonsVoyage)
    };
};

/**
 * Groupe les livraisons par point de vente
 */
const grouperLivraisonsParPointDeVente = (livraisons) => {
    const grouped = {};
    
    livraisons.forEach(livraison => {
        const pointDeVenteId = livraison.commande?.pointDeVente?._id || 'unknown';
        const pointDeVenteName = livraison.commande?.pointDeVente?.nom || 'Client inconnu';
        
        if (!grouped[pointDeVenteId]) {
            grouped[pointDeVenteId] = {
                pointDeVente: livraison.commande?.pointDeVente,
                nom: pointDeVenteName,
                adresse: livraison.commande?.pointDeVente?.adresse || livraison.adresse_livraison,
                telephone: livraison.commande?.pointDeVente?.telephone,
                livraisons: [],
                totalProduits: 0
            };
        }
        
        grouped[pointDeVenteId].livraisons.push(livraison);
        grouped[pointDeVenteId].totalProduits += livraison.produits?.length || 0;
    });
    
    return Object.values(grouped);
};

/**
 * Valide si le voyage peut être démarré
 */
const validerVoyageAvantDemarrage = (voyage, livraisons) => {
    const validations = {
        isValid: true,
        errors: [],
        warnings: []
    };

    // Vérification 1: Au moins une livraison non annulée
    const livraisonsNonAnnulees = livraisons.filter(l => l.statut !== 'ANNULEE');
    if (livraisonsNonAnnulees.length === 0) {
        validations.isValid = false;
        validations.errors.push("Aucune livraison active - toutes sont annulées");
    }

    // Vérification 2: Camion assigné
    if (!voyage.camion) {
        validations.isValid = false;
        validations.errors.push("Aucun camion assigné au voyage");
    }

    // Vérification 3: Chauffeur assigné
    if (!voyage.chauffeur) {
        validations.isValid = false;
        validations.errors.push("Aucun chauffeur assigné au voyage");
    }

    // Avertissement: Beaucoup de livraisons annulées
    const pourcentageAnnulees = (livraisons.filter(l => l.statut === 'ANNULEE').length / livraisons.length) * 100;
    if (pourcentageAnnulees > 50) {
        validations.warnings.push(`${Math.round(pourcentageAnnulees)}% des livraisons sont annulées`);
    }

    return validations;
};

/**
 * Affiche un résumé des données du voyage avant démarrage
 */
export const afficherResumeVoyage = (donneesVoyage) => {
    if (!donneesVoyage.hasVoyage) {
        console.log("❌", donneesVoyage.message);
        return;
    }

    const { voyage, statistiques, validations } = donneesVoyage;
    
    console.log("🚛 VOYAGE ACTUEL - DONNÉES AVANT DÉMARRAGE");
    console.log("==========================================");
    console.log(`📋 ID: ${voyage.id}`);
    console.log(`📅 Départ prévu: ${new Date(voyage.dateDepart).toLocaleString()}`);
    console.log(`🚚 Camion: ${voyage.camion.immatriculation} (${voyage.camion.modele})`);
    console.log(`👤 Chauffeur: ${voyage.chauffeur.prenom} ${voyage.chauffeur.nom}`);
    console.log("");
    console.log("📊 STATISTIQUES:");
    console.log(`   • ${statistiques.totalLivraisons} livraisons au total`);
    console.log(`   • ${statistiques.livraisonsEnAttente} en attente`);
    console.log(`   • ${statistiques.livraisonsAnnulees} annulées`);
    console.log(`   • ${statistiques.pointsDeVenteUniques} points de vente différents`);
    console.log(`   • ${donneesVoyage.totalProduits} produits à livrer`);
    console.log("");
    
    if (validations.errors.length > 0) {
        console.log("❌ ERREURS:");
        validations.errors.forEach(error => console.log(`   • ${error}`));
    }
    
    if (validations.warnings.length > 0) {
        console.log("⚠️ AVERTISSEMENTS:");
        validations.warnings.forEach(warning => console.log(`   • ${warning}`));
    }
    
    console.log(`✅ Peut démarrer: ${donneesVoyage.peutDemarrer ? 'OUI' : 'NON'}`);
};