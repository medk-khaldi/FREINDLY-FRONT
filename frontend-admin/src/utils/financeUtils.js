/**
 * Snap floating-point noise: values within 0.001 of a 2dp boundary snap to it.
 * Example: 5499.999 → 5500.000 (not 5499.999)
 */
const snap2dp = (v) => {
    const r = Math.round(v * 100) / 100;
    return Math.abs(v - r) <= 0.001 ? r : v;
};

/**
 * Calcule les détails financiers d'une commande pour affichage
 * @param {Object} order - L'objet commande
 * @returns {Object} { subtotal, subtotalHorsRemise, frais, promo, fidelite, total, economies, isValid }
 */
export function calculateOrderFinancials(order) {
    if (!order) return { subtotal: 0, subtotalHorsRemise: 0, frais: 0, promo: 0, fidelite: 0, total: 0, economies: 0, isValid: false };

    // 1. Calcul des sous-totaux (Actuel et Hors Remise)
    let subtotal = 0;
    let subtotalHorsRemise = 0;

    order.lignesCommande?.forEach((ligne) => {
        // Utiliser quantite_reellement_commandee si présente, sinon calculer
        const qte = ligne.quantite_reellement_commandee !== undefined
            ? ligne.quantite_reellement_commandee
            : (ligne.quantite - (ligne.quantite_annulee || 0));
        
        const pu = ligne.prix_unitaire || 0;
        // On cherche le prix original : prix_unitaire_original (si stocké) ou prix_reference du produit
        const puOriginal = ligne.prix_unitaire_original || (ligne.produit?.prix_reference && ligne.produit.prix_reference > pu ? ligne.produit.prix_reference : pu);
        
        subtotal += (qte * pu);
        subtotalHorsRemise += (qte * puOriginal);
    });
    
    // Snap floating-point noise
    subtotal = snap2dp(subtotal);
    subtotalHorsRemise = snap2dp(subtotalHorsRemise);

    // 2. Récupérer les frais et remises
    let frais = order.fraisLivraison !== undefined ? order.fraisLivraison : (subtotal >= 100 ? 0 : 8);
    
    if (subtotal === 0 && order.fraisLivraison === undefined) {
        frais = 0;
    }

    if (subtotal >= 100) {
        frais = 0;
    }

    const promo = order.codePromo?.reduction || 0;
    const fidelite = order.fidelite?.reduction || 0;
    
    // 3. Calcul du total final et des économies
    // Use stored total if available (most accurate)
    const total = (order.total && order.total > 0)
        ? snap2dp(order.total)
        : Math.max(0, subtotal + frais - promo - fidelite);
    
    const economies = (subtotalHorsRemise - subtotal) + promo + fidelite;

    // 4. Vérifier si le total correspond à celui stocké en BD
    const isValid = Math.abs(total - (order.total || 0)) < 0.1; // Plus grande tolérance pour les arrondis frontend
    
    return {
        subtotal: Number(subtotal.toFixed(3)),
        subtotalHorsRemise: Number(subtotalHorsRemise.toFixed(3)),
        frais: Number(frais.toFixed(3)),
        promo: Number(promo.toFixed(3)),
        fidelite: Number(fidelite.toFixed(3)),
        total: Number(total.toFixed(3)),
        economies: Number(economies.toFixed(3)),
        isValid
    };
}

/**
 * Calcule le total d'une livraison
 */
export function calculateLivraisonFinancials(livraison) {
    if (!livraison) return { subtotal: 0, subtotalHorsRemise: 0, frais: 0, promo: 0, fidelite: 0, total: 0, economies: 0 };

    const cmd = livraison.commande;
    const isMarketplace = !!(cmd?.client);
    
    // Calcul du sous-total des lignes
    const lines = (livraison.lignesLivraison && livraison.lignesLivraison.length > 0) 
        ? livraison.lignesLivraison 
        : (cmd?.lignesCommande || []);

    let subtotal = 0;
    let subtotalHorsRemise = 0;

    lines.forEach((ligne) => {
        if (ligne.statut_produit === 'ECHEC') return;
        
        const pu = ligne.prix_unitaire !== undefined 
            ? ligne.prix_unitaire 
            : (cmd?.lignesCommande?.find(lc => 
                (lc.produit?._id || lc.produit)?.toString() === (ligne.produit?._id || ligne.produit)?.toString()
            )?.prix_unitaire || 0);

        const puOriginal = ligne.prix_unitaire_original || (ligne.produit?.prix_reference && ligne.produit.prix_reference > pu ? ligne.produit.prix_reference : pu);
        
        const qte = ligne.quantite || 0;
        subtotal += (qte * pu);
        subtotalHorsRemise += (qte * puOriginal);
    });

    // ✅ Priorité au sousTotal stocké en BD (correctement arrondi par le serveur)
    //    Évite: 3000 × 1.833333 = 5499.999 au lieu de 5500
    if (cmd?.sousTotal && cmd.sousTotal > 0) {
        subtotal = cmd.sousTotal;
    }

    // Snap floating-point noise
    subtotal = snap2dp(subtotal);
    subtotalHorsRemise = snap2dp(subtotalHorsRemise);

    if (isMarketplace && cmd) {
        let frais = cmd.fraisLivraison !== undefined ? cmd.fraisLivraison : 8;
        if (subtotal >= 100) frais = 0;

        const promo = cmd.codePromo?.reduction || 0;
        const fidelite = cmd.fidelite?.reduction || 0;
        
        // Use stored total if available (most accurate)
        const total = (cmd.total && cmd.total > 0)
            ? snap2dp(cmd.total)
            : Math.max(0, subtotal + frais - promo - fidelite);
        
        const economies = (subtotalHorsRemise - subtotal) + promo + fidelite;

        return {
            subtotal: Number(subtotal.toFixed(3)),
            subtotalHorsRemise: Number(subtotalHorsRemise.toFixed(3)),
            frais: Number(frais.toFixed(3)),
            promo: Number(promo.toFixed(3)),
            fidelite: Number(fidelite.toFixed(3)),
            total: Number(total.toFixed(3)),
            economies: Number(economies.toFixed(3))
        };
    }

    return {
        subtotal: Number(subtotal.toFixed(3)),
        subtotalHorsRemise: Number(subtotalHorsRemise.toFixed(3)),
        frais: 0,
        promo: 0,
        fidelite: 0,
        total: Number(subtotal.toFixed(3)),
        economies: Number((subtotalHorsRemise - subtotal).toFixed(3))
    };
}
