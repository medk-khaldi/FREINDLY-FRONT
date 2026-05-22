/**
 * Utilitaire pour déboguer les données de voyage et livraisons
 */

export const debugVoyageData = (currentVoyage, voyageLivraisons) => {
    console.log("🔍 DEBUG - Données du voyage actuel:");
    console.log("=====================================");
    
    if (!currentVoyage) {
        console.log("❌ Aucun voyage actuel");
        return;
    }
    
    console.log("📋 Voyage:", {
        id: currentVoyage._id,
        statut: currentVoyage.statut,
        camion: currentVoyage.camion?.immatriculation,
        chauffeur: currentVoyage.chauffeur?.nom
    });
    
    console.log("📦 Livraisons:", voyageLivraisons.length);
    
    voyageLivraisons.forEach((livraison, index) => {
        console.log(`\n📍 Livraison ${index + 1}:`, {
            id: livraison._id,
            statut: livraison.statut,
            client: livraison.commande?.pointDeVente?.nom || 'Client inconnu',
            adresse: livraison.commande?.pointDeVente?.adresse || livraison.adresse_livraison
        });
        
        // Vérifier les lignes de commande
        if (livraison.commande?.lignesCommande) {
            console.log("  📋 Lignes de commande:", livraison.commande.lignesCommande.length);
            livraison.commande.lignesCommande.forEach((ligne, ligneIndex) => {
                console.log(`    ${ligneIndex + 1}. ${ligne.produit?.nom || 'Produit inconnu'}:`, {
                    quantite: ligne.quantite,
                    quantite_lots: ligne.quantite_lots,
                    lot: ligne.lot?.nom,
                    image: ligne.produit?.image ? 'Oui' : 'Non'
                });
            });
        } else {
            console.log("  ⚠️ Pas de lignes de commande");
        }
        
        // Vérifier les lignes de livraison
        if (livraison.lignesLivraison) {
            console.log("  📦 Lignes de livraison:", livraison.lignesLivraison.length);
            livraison.lignesLivraison.forEach((ligne, ligneIndex) => {
                console.log(`    ${ligneIndex + 1}. ${ligne.produit?.nom || 'Produit inconnu'}:`, {
                    quantite: ligne.quantite,
                    quantite_lots: ligne.quantite_lots,
                    lot: ligne.lot?.nom,
                    image: ligne.produit?.image ? 'Oui' : 'Non'
                });
            });
        } else {
            console.log("  ⚠️ Pas de lignes de livraison");
        }
    });
    
    console.log("\n✅ Fin du debug");
};

export const debugClientGroups = (clientsUniques) => {
    console.log("🏪 DEBUG - Groupes de clients:");
    console.log("==============================");
    
    clientsUniques.forEach((clientGroup, index) => {
        console.log(`\n🏪 Client ${index + 1}: ${clientGroup.nom}`);
        console.log(`   📍 Adresse: ${clientGroup.pointDeVente?.adresse || 'Non définie'}`);
        console.log(`   📦 Livraisons: ${clientGroup.livraisons.length}`);
        console.log(`   🔢 Total quantité: ${clientGroup.totalQuantite}`);
        
        // Analyser les produits de ce client
        const produitsClient = [];
        
        clientGroup.livraisons.forEach(livraison => {
            if (livraison.lignesLivraison && livraison.lignesLivraison.length > 0) {
                livraison.lignesLivraison.forEach(ligne => {
                    if (ligne.produit) {
                        produitsClient.push({
                            source: 'lignesLivraison',
                            nom: ligne.produit.nom,
                            quantite: ligne.quantite,
                            quantite_lots: ligne.quantite_lots,
                            lot: ligne.lot?.nom,
                            image: ligne.produit.image ? 'Oui' : 'Non'
                        });
                    }
                });
            } else if (livraison.commande && livraison.commande.lignesCommande) {
                livraison.commande.lignesCommande.forEach(ligne => {
                    if (ligne.produit) {
                        produitsClient.push({
                            source: 'lignesCommande',
                            nom: ligne.produit.nom,
                            quantite: ligne.quantite,
                            quantite_lots: ligne.quantite_lots,
                            lot: ligne.lot?.nom,
                            image: ligne.produit.image ? 'Oui' : 'Non'
                        });
                    }
                });
            }
        });
        
        console.log(`   🛍️ Produits trouvés: ${produitsClient.length}`);
        produitsClient.forEach((produit, prodIndex) => {
            console.log(`      ${prodIndex + 1}. [${produit.source}] ${produit.nom} - ${produit.quantite || produit.quantite_lots} ${produit.lot || 'u.'}`);
        });
    });
    
    console.log("\n✅ Fin du debug clients");
};