import React, { useState, useEffect } from 'react';
import factureService from '../../services/factureService';

const FactureButton = ({ livraisonId, className = "" }) => {
  const [facture, setFacture] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (livraisonId) {
      loadFacture();
    }
  }, [livraisonId]);

  const loadFacture = async () => {
    try {
      setLoading(true);
      const response = await factureService.getFactureLivraison(livraisonId);
      setFacture(response.facture);
    } catch (err) {
      // Pas de facture trouvée, c'est normal
      if (err.response?.status !== 404) {
        console.error('Erreur facture:', err);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async (e) => {
    e.stopPropagation(); // Empêcher la propagation du clic
    
    if (!facture) return;
    
    try {
      const response = await factureService.generatePDF(facture._id);
      // Pour l'instant, afficher les données dans la console
      // TODO: Implémenter la génération PDF côté client
      console.log('Données facture PDF:', response.facture);
      
      // Créer un objet avec les données formatées pour l'impression
      const factureData = response.facture;
      const printWindow = window.open('', '_blank');
      
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Facture ${factureData.numero}</title>
              <style>
                body { font-family: Arial, sans-serif; margin: 20px; }
                .header { text-align: center; margin-bottom: 30px; }
                .info { display: flex; justify-content: space-between; margin-bottom: 20px; }
                .table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
                .table th, .table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                .table th { background-color: #f2f2f2; }
                .total { text-align: right; font-weight: bold; font-size: 18px; }
                .status { padding: 5px 10px; border-radius: 5px; display: inline-block; }
                .status.proforma { background-color: #e3f2fd; color: #1976d2; }
                .status.en-attente { background-color: #fff3e0; color: #f57c00; }
                .status.payee { background-color: #e8f5e8; color: #388e3c; }
              </style>
            </head>
            <body>
              <div class="header">
                <h1>FACTURE ${factureData.numero}</h1>
                <p>Date: ${new Date(factureData.date_creation).toLocaleDateString('fr-FR')}</p>
                <span class="status ${factureData.statut.toLowerCase().replace('_', '-')}">${factureData.statut}</span>
              </div>
              
              <div class="info">
                <div>
                  <h3>Livraison</h3>
                  <p>Numéro: ${factureData.livraison.numero}</p>
                  <p>Date: ${new Date(factureData.livraison.date_creation).toLocaleDateString('fr-FR')}</p>
                </div>
                <div>
                  <h3>Point de vente</h3>
                  <p>${factureData.commande.point_de_vente.nom}</p>
                  <p>${factureData.commande.point_de_vente.adresse}</p>
                </div>
              </div>
              
              <table class="table">
                <thead>
                  <tr>
                    <th>Produit</th>
                    <th>Quantité</th>
                    <th>Prix unitaire</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  ${factureData.lignes.map(ligne => `
                    <tr>
                      <td>${ligne.produit}</td>
                      <td>${ligne.quantite}</td>
                      <td>${ligne.prix_unitaire.toFixed(2)} €</td>
                      <td>${ligne.total.toFixed(2)} €</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
              
              <div class="total">
                Total: ${factureData.montant_total.toFixed(2)} €
              </div>
              
              <script>
                window.onload = function() {
                  window.print();
                  window.onafterprint = function() {
                    window.close();
                  };
                };
              </script>
            </body>
          </html>
        `);
        printWindow.document.close();
      }
    } catch (err) {
      console.error('Erreur génération PDF:', err);
      alert('Erreur lors de la génération du PDF');
    }
  };

  if (loading) {
    return (
      <button 
        className={`inline-flex items-center justify-center gap-2 px-3 py-2 bg-slate-300 text-slate-500 rounded-lg text-sm font-medium cursor-not-allowed ${className}`}
        disabled
      >
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-slate-500"></div>
        Facture
      </button>
    );
  }

  if (!facture) {
    return (
      <button 
        className={`inline-flex items-center justify-center gap-2 px-3 py-2 bg-slate-200 text-slate-500 rounded-lg text-sm font-medium cursor-not-allowed ${className}`}
        disabled
        title="Aucune facture disponible"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        Pas de facture
      </button>
    );
  }

  const statutInfo = factureService.formatStatut(facture.statut);

  return (
    <button
      onClick={handleDownloadPDF}
      className={`inline-flex items-center justify-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all text-sm font-medium active:scale-95 ${className}`}
      title={`Télécharger facture ${statutInfo.label}`}
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
      {statutInfo.icon} Facture
    </button>
  );
};

export default FactureButton;