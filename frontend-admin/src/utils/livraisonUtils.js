/**
 * Snap floating-point noise: values within 0.001 of a 2dp boundary snap to it.
 * Example: 5499.999 → 5500.000 (not 5499.999)
 */
const snap2dp = (v) => {
    const r = Math.round(v * 100) / 100;
    return Math.abs(v - r) <= 0.001 ? r : v;
};

/**
 * Calcule les détails financiers d'une livraison
 * @param {Object} livraison 
 * @returns {Object} - { total, sousTotal, fraisLivraison, remisePromo, remiseFidelite }
 */
export const calculateLivraisonFinancials = (livraison) => {
    if (!livraison) return { total: 0, sousTotal: 0, fraisLivraison: 0, remisePromo: 0, remiseFidelite: 0 };

    // If delivery failed, entire financial balance is 0
    if (livraison.statut === 'ECHEC') {
        return { total: 0, sousTotal: 0, fraisLivraison: 0, remisePromo: 0, remiseFidelite: 0 };
    }

    let sousTotal = 0;
    const lines = (livraison.lignesLivraison && livraison.lignesLivraison.length > 0) 
        ? livraison.lignesLivraison 
        : (livraison.commande?.lignesCommande || []);

    lines.forEach(ligne => {
        let prix_unitaire = ligne.prix_unitaire;
        if (prix_unitaire === undefined && livraison.commande?.lignesCommande) {
            const matchingCmdLine = livraison.commande.lignesCommande.find(lc => 
                (lc.produit?._id || lc.produit)?.toString() === (ligne.produit?._id || ligne.produit)?.toString()
            );
            prix_unitaire = matchingCmdLine?.prix_unitaire || 0;
        }

        const isEchec = ligne.statut_produit === 'ECHEC';
        if (!isEchec) {
            sousTotal += (ligne.quantite || 0) * (prix_unitaire || 0);
        }
    });
    
    // ✅ Use stored sousTotal if available (correctly saved by server)
    if (livraison.commande?.sousTotal && livraison.commande.sousTotal > 0) {
        sousTotal = livraison.commande.sousTotal;
    }
    
    // Snap floating-point noise (e.g. 5499.999 → 5500)
    sousTotal = snap2dp(sousTotal);
    sousTotal = Math.round(sousTotal * 1000) / 1000;

    let fraisLivraison = 0;
    let remisePromo = 0;
    let remiseFidelite = 0;
    const isMarketplace = !!livraison.commande?.client;

    if (livraison.commande) {
        const cmd = livraison.commande;
        
        // ✅ RÈGLE: Unifiée B2B/B2C - Si fraisLivraison absent, calculer basé sur le seuil de 100 DT
        fraisLivraison = cmd.fraisLivraison !== undefined ? cmd.fraisLivraison : (sousTotal >= 100 ? 0 : 8);
        
        if (sousTotal >= 100) {
            fraisLivraison = 0;
        }

        if (isMarketplace) {
            remisePromo = cmd.codePromo?.reduction || 0;
            remiseFidelite = cmd.fidelite?.reduction || 0;
        }
    }

    // Use stored total if available
    let rawTotal;
    if (livraison.commande?.total && livraison.commande.total > 0) {
        rawTotal = snap2dp(livraison.commande.total);
    } else {
        rawTotal = Math.max(0, sousTotal + fraisLivraison - remisePromo - remiseFidelite);
    }
    const total = Math.round(rawTotal * 1000) / 1000;

    console.log(`📊 [DEBUG] Recalcul financier livraison:`, {
        livraisonId: livraison._id,
        sousTotal,
        fraisLivraison,
        remisePromo,
        remiseFidelite,
        total,
        isMarketplace
    });

    return {
        total,
        sousTotal,
        fraisLivraison,
        remisePromo,
        remiseFidelite
    };
};

/**
 * Calcule le montant total d'une livraison basé sur ses lignes et les prix de la commande
 * @param {Object} livraison - L'objet livraison
 * @returns {number} - Le total calculé
 */
export const calculateLivraisonTotal = (livraison) => {
    if (!livraison) return 0;
    
    // Si aucun produit n'a été marqué en échec LOCALEMENT, on peut utiliser le montant stocké
    const hasLocalEchec = livraison.lignesLivraison?.some(l => l.statut_produit === 'ECHEC');
    if (!hasLocalEchec && livraison.montant_total !== undefined && livraison.montant_total > 0) {
        // ✅ Appliquer snap2dp pour corriger le bruit flottant stocké (ex: 5499.999)
        return snap2dp(livraison.montant_total);
    }

    return calculateLivraisonFinancials(livraison).total;
};


/**
 * Retourne le reste à payer pour une livraison
 */
export const calculateLivraisonReste = (livraison) => {
    const total = calculateLivraisonTotal(livraison);
    const paye = livraison.montant_paye || 0;
    const rawReste = Math.max(0, total - paye);
    return Math.round(rawReste * 1000) / 1000;
};
