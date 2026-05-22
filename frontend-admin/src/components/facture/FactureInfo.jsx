import React, { useState, useEffect } from 'react';
import factureService from '../../services/factureService';

const FactureInfo = ({ livraisonId, compact = false }) => {
  const [facture, setFacture] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (livraisonId) {
      loadFacture();
    }
  }, [livraisonId]);

  const loadFacture = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await factureService.getFactureLivraison(livraisonId);
      setFacture(response.facture);
    } catch (err) {
      if (err.response?.status !== 404) {
        setError('Erreur lors du chargement de la facture');
        console.error('Erreur facture:', err);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!facture) return;
    
    try {
      const response = await factureService.generatePDF(facture._id);
      // Pour l'instant, afficher les données dans la console
      // TODO: Implémenter la génération PDF côté client
      console.log('Données facture PDF:', response.facture);
      alert('Données de facture générées (voir console)');
    } catch (err) {
      console.error('Erreur génération PDF:', err);
      alert('Erreur lors de la génération du PDF');
    }
  };

  if (loading) {
    return (
      <div className={`facture-info ${compact ? 'compact' : ''}`}>
        <div className="loading">
          <span>📄</span> Chargement facture...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`facture-info error ${compact ? 'compact' : ''}`}>
        <span>⚠️</span> {error}
      </div>
    );
  }

  if (!facture) {
    return (
      <div className={`facture-info no-facture ${compact ? 'compact' : ''}`}>
        <span>📄</span> Aucune facture
      </div>
    );
  }

  const statutInfo = factureService.formatStatut(facture.statut);
  const montantFormate = factureService.formatMontant(facture.montant_total);

  if (compact) {
    return (
      <div className="facture-info compact">
        <div className="facture-badge">
          <span className={`statut-badge ${statutInfo.color}`}>
            {statutInfo.icon} {statutInfo.label}
          </span>
          <span className="montant">{montantFormate}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="facture-info">
      <div className="facture-header">
        <h4>📄 Facture</h4>
        <span className={`statut-badge ${statutInfo.color}`}>
          {statutInfo.icon} {statutInfo.label}
        </span>
      </div>
      
      <div className="facture-details">
        <div className="detail-row">
          <span className="label">Numéro:</span>
          <span className="value">{facture.id_formate || 'FAC-N/A'}</span>
        </div>
        
        <div className="detail-row">
          <span className="label">Montant:</span>
          <span className="value montant-total">{montantFormate}</span>
        </div>
        
        <div className="detail-row">
          <span className="label">Créée le:</span>
          <span className="value">{new Date(facture.date_creation).toLocaleDateString('fr-FR')}</span>
        </div>
        
        {facture.date_echeance && (
          <div className="detail-row">
            <span className="label">Échéance:</span>
            <span className="value">{new Date(facture.date_echeance).toLocaleDateString('fr-FR')}</span>
          </div>
        )}
      </div>

      <div className="facture-actions">
        <button 
          className="btn-pdf"
          onClick={handleDownloadPDF}
          title="Télécharger la facture PDF"
        >
          📥 PDF
        </button>
      </div>
    </div>
  );
};

export default FactureInfo;