import React, { useState, useEffect, useRef } from 'react';
import factureService from '../../services/factureService';
import { getDeliveryById } from '../../services/deliveryService';
import Modal from '../common/Modal';
import html2pdf from 'html2pdf.js';
import { ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import { getClientInfo } from '../../utils/clientInfoUtils';


const FactureModal = ({ isOpen, onClose, factureId }) => {
  const [facture, setFacture] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const invoiceRef = useRef();

  useEffect(() => {
    if (isOpen && factureId) {
      loadFacture();
    }
  }, [isOpen, factureId]);

  const loadFacture = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getDeliveryById(factureId);

      let id_formate = 'FAC-N/A';
      if (data.commande && data.commande.numero_commande) {
        id_formate = `FAC-${data.commande.numero_commande}-${data.numero_livraison || 1}`;
      } else if (data.numero_livraison) {
        id_formate = `FAC-${data.numero_livraison}`;
      }

      // Calculer le montant total dynamiquement si manquant ou pour Proforma
      const totalCalculated = (data.lignesLivraison || []).reduce((acc, ligne) => {
        if (ligne.statut_produit === 'ECHEC') return acc;
        const lc = (data.commande?.lignesCommande || []).find(l => {
          const pId = l.produit?._id || l.produit;
          const lPId = ligne.produit?._id || ligne.produit;
          const match = pId?.toString() === lPId?.toString();
          if (ligne.lot) {
            const lId = l.lot?._id || l.lot;
            const lLotId = ligne.lot?._id || ligne.lot;
            return match && lId?.toString() === lLotId?.toString();
          }
          return match;
        });
        const price = lc?.prix_unitaire || ligne.produit?.prix_unitaire || ligne.produit?.prix_reference || 0;

        // Calculer la quantité en lots si applicable
        const lot = ligne.lot;
        const qtePourPrix = lot && lot.quantite_unitaire ? (ligne.quantite / lot.quantite_unitaire) : ligne.quantite;

        return acc + (qtePourPrix * price);
      }, 0);

      const isCard = data.commande?.mode_paiement === 'CARTE';
      const finalTotal = data.montant_total > 0 ? data.montant_total : totalCalculated;
      const payments = data.paiements && data.paiements.length > 0
        ? data.paiements
        : (isCard ? [{ methode: 'CARTE', montant: finalTotal, date: data.commande?.date_creation || data.date_creation || new Date() }] : []);

      const mappedFacture = {
        _id: data._id,
        livraison: data,
        commande: data.commande,
        montant_total: finalTotal,
        statut: (data.statut_paiement === 'PAYEE' || isCard) ? 'PAYEE' :
          (data.statut_paiement === 'PARTIELLEMENT_PAYEE' ? 'EN_ATTENTE' : 'PROFORMA'),
        date_creation: data.date_creation || new Date(),
        date_echeance: null,
        id_formate: id_formate,
        paiements: payments,
        chauffeur: data.voyage?.chauffeur
      };

      setFacture(mappedFacture);
    } catch (err) {
      setError('Erreur lors du chargement des détails de la livraison');
      console.error('Erreur facture/livraison:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
    const element = invoiceRef.current;
    const wrapper = element.parentElement;
    wrapper.style.display = 'block';
    wrapper.style.position = 'fixed';
    wrapper.style.left = '-9999px';
    wrapper.style.top = '0';

    const opt = {
      margin: [8, 8, 8, 8],
      filename: `${facture.id_formate || 'Facture'}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        logging: false,
        width: 680,
        windowWidth: 680
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
    };

    try {
      await html2pdf().from(element).set(opt).save();
    } finally {
      wrapper.style.display = 'none';
      wrapper.style.position = '';
      wrapper.style.left = '';
      wrapper.style.top = '';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const formatMontant = (montant) => factureService.formatMontant(montant);
  const getStatutInfo = (statut) => factureService.formatStatut(statut);

  if (!isOpen) return null;

  // Computed values for PDF
  const livraison = facture?.livraison;
  const commande = facture?.commande;
  const paiements = facture?.paiements || [];
  const deliveryItems = livraison?.lignesLivraison || [];
  const dateObj = facture ? new Date(facture.date_creation) : new Date();
  const formattedDate = dateObj.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  const formattedTime = dateObj.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const pdfPaymentMethods = paiements.length > 0
    ? [...new Set(paiements.map(p => p.methode))].join(', ')
    : (livraison?.statut_paiement === 'NON_PAYEE' ? '---' : (livraison?.methode_paiement || 'ESPECES'));
  const totalPaye = paiements.reduce((acc, p) => acc + (p.montant || 0), 0);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Détails de la facture">
      <div className="space-y-6">

        {/* Hidden PDF Template */}
        <div style={{ display: 'none' }}>
          <div
            ref={invoiceRef}
            style={{
              width: '680px', padding: '40px', background: '#fff',
              fontFamily: 'Arial, Helvetica, sans-serif', color: '#1e293b',
              boxSizing: 'border-box', overflow: 'hidden'
            }}
          >
            {/* PDF Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #1e293b', paddingBottom: '24px', marginBottom: '24px' }}>
              <div>
                <div style={{ marginBottom: '12px' }}>
                  <h1 style={{ fontSize: '20px', fontWeight: 900, color: '#1e293b', margin: 0, textTransform: 'uppercase', letterSpacing: '-0.5px' }}>Distribution Alimentaire</h1>
                  <p style={{ fontSize: '9px', fontWeight: 700, color: '#94a3b8', margin: '2px 0 0 0', textTransform: 'uppercase', letterSpacing: '2px' }}>Plateforme de logistique digitale</p>
                </div>
                <div style={{ fontSize: '10px', color: '#64748b', lineHeight: '1.6' }}>
                  <p style={{ margin: 0 }}>Zone Industrielle de Tunis, Lot 42</p>
                  <p style={{ margin: 0 }}>Tunis, Tunisie • +216 71 000 000</p>
                  <p style={{ margin: 0 }}>contact@distribution-alimentaire.com</p>
                  <p style={{ margin: '4px 0 0 0', fontWeight: 700, color: '#1e293b' }}>MF : 1234567/A/B/C/000</p>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: '14px', fontWeight: 900, color: '#1e293b', margin: 0 }}>FACTURE N° {facture?.id_formate || 'FAC-N/A'}</p>
                <p style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', margin: '2px 0 0 0', textTransform: 'uppercase' }}>Date : {formattedDate}</p>
                <p style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', margin: '2px 0 0 0', textTransform: 'uppercase' }}>Heure : {formattedTime}</p>
                <p style={{ fontSize: '11px', fontWeight: 900, color: facture?.statut === 'PAYEE' ? '#059669' : '#f59e0b', margin: '6px 0 0 0', textTransform: 'uppercase' }}>
                  {facture?.statut === 'PAYEE' ? '✔ PAYÉE' : facture?.statut === 'EN_ATTENTE' ? '⏳ PAIEMENT EN ATTENTE' : 'PROFORMA'}
                </p>
              </div>
            </div>

            {/* Client & Logistics */}
            <div style={{ display: 'flex', gap: '24px', marginBottom: '28px' }}>
              <div style={{ flex: 1, background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                {(() => {
                  const clientInfo = getClientInfo(commande);
                  return (
                    <>
                      <h3 style={{ fontSize: '9px', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '8px', fontStyle: 'italic' }}>Facturé à ({clientInfo.label})</h3>
                      <p style={{ fontSize: '15px', fontWeight: 900, color: '#1e293b', margin: '0 0 4px 0' }}>{clientInfo.nom}</p>
                      <div style={{ fontSize: '10px', color: '#475569', lineHeight: '1.6' }}>
                        <p style={{ margin: 0 }}>{clientInfo.adresse || 'Adresse non renseignée'}</p>
                        <p style={{ margin: 0 }}>Tél : {clientInfo.telephone || '---'}</p>
                        <p style={{ margin: 0 }}>Email : {clientInfo.email || '---'}</p>
                      </div>
                    </>
                  );
                })()}
              </div>
              <div style={{ flex: 1, padding: '16px' }}>
                <h3 style={{ fontSize: '9px', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '8px', fontStyle: 'italic' }}>Détails Logistiques</h3>
                <table style={{ width: '100%', fontSize: '11px', fontWeight: 700, color: '#334155' }}>
                  <tbody>
                    <tr><td style={{ padding: '3px 0' }}>Chauffeur :</td><td style={{ textAlign: 'right', color: '#1e293b' }}>{facture?.chauffeur?.utilisateur?.username || '---'}</td></tr>
                    <tr><td style={{ padding: '3px 0' }}>Statut :</td><td style={{ textAlign: 'right', color: '#059669', textTransform: 'uppercase' }}>{livraison?.statut_paiement || 'EN ATTENTE'}</td></tr>
                    <tr><td style={{ padding: '3px 0' }}>Méthode :</td><td style={{ textAlign: 'right', color: '#1e293b', fontWeight: 900, textTransform: 'uppercase' }}>{pdfPaymentMethods}</td></tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Items Table */}
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '28px' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #1e293b' }}>
                  <th style={{ padding: '8px 0', fontSize: '10px', fontWeight: 900, color: '#1e293b', textTransform: 'uppercase', textAlign: 'left' }}>Désignation</th>
                  <th style={{ padding: '8px 0', fontSize: '10px', fontWeight: 900, color: '#1e293b', textTransform: 'uppercase', textAlign: 'center' }}>Qté</th>
                  <th style={{ padding: '8px 0', fontSize: '10px', fontWeight: 900, color: '#1e293b', textTransform: 'uppercase', textAlign: 'right' }}>Prix Unit.</th>
                  <th style={{ padding: '8px 0', fontSize: '10px', fontWeight: 900, color: '#1e293b', textTransform: 'uppercase', textAlign: 'right' }}>Total HT</th>
                </tr>
              </thead>
              <tbody>
                {deliveryItems.map((item, idx) => {
                  const produit = item.produit || {};

                  // Trouver le prix négocié dans la commande
                  const ligneCommande = (commande?.lignesCommande || []).find(lc => {
                    const pId = lc.produit?._id || lc.produit;
                    const match = pId === produit._id;
                    if (item.lot) {
                      const lId = lc.lot?._id || lc.lot;
                      return match && lId === item.lot._id;
                    }
                    return match && !lc.lot;
                  });

                  const price = ligneCommande?.prix_unitaire || produit.prix_unitaire || produit.prix_reference || 0;
                  const lot = item.lot;
                  const qteEnLots = lot && lot.quantite_unitaire ? Math.floor(item.quantite / lot.quantite_unitaire) : null;
                  const displayQte = qteEnLots !== null ? `${qteEnLots} ${lot.nom} (×${lot.quantite_unitaire})` : `${item.quantite}`;

                  const isEchec = item.statut_produit === 'ECHEC';
                  
                  // ✅ FIX: Le total doit toujours être (Quantité totale d'unités * Prix unitaire)
                  const total = isEchec ? 0 : (item.quantite * price);
                  
                  // ✅ Pour la cohérence visuelle
                  const priceToDisplay = lot && lot.quantite_unitaire ? (price * lot.quantite_unitaire) : price;

                  return (
                    <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9', opacity: isEchec ? 0.5 : 1 }}>
                      <td style={{ padding: '10px 0' }}>
                        <p style={{ fontSize: '12px', fontWeight: 900, color: '#1e293b', margin: 0 }}>
                          {isEchec && <span style={{ color: '#ef4444' }}>[ÉCHEC] </span>}
                          {produit.nom || 'Produit inconnu'}
                        </p>
                        <p style={{ fontSize: '9px', color: '#94a3b8', fontWeight: 700, margin: '2px 0 0 0' }}>
                          {lot ? `Lot: ${lot.nom} (×${lot.quantite_unitaire} ${produit.unite?.nom || 'u'})` : `Unité : ${produit.unite?.nom || 'unité'}`}
                        </p>
                      </td>
                      <td style={{ padding: '10px 0', textAlign: 'center', fontSize: '12px', fontWeight: 900, color: '#334155' }}>{displayQte}</td>
                      <td style={{ padding: '10px 0', textAlign: 'right', fontSize: '12px', fontWeight: 700, color: '#334155' }}>{priceToDisplay.toLocaleString()} DT</td>
                      <td style={{ padding: '10px 0', textAlign: 'right', fontSize: '12px', fontWeight: 900, color: '#1e293b' }}>{total.toLocaleString()} DT</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Totals + Payment History */}
            <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start', justifyContent: 'flex-end', marginBottom: '28px' }}>
              {/* Payment history */}
              {paiements.length > 0 && (
                <div style={{ flex: 1 }}>
                  <h4 style={{ fontSize: '9px', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '8px' }}>Historique des Paiements</h4>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <th style={{ padding: '4px 0', textAlign: 'left', color: '#64748b', fontWeight: 700 }}>Date</th>
                        <th style={{ padding: '4px 0', textAlign: 'left', color: '#64748b', fontWeight: 700 }}>Méthode</th>
                        <th style={{ padding: '4px 0', textAlign: 'right', color: '#64748b', fontWeight: 700 }}>Montant</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paiements.map((p, i) => (
                        <tr key={i} style={{ borderBottom: '1px solid #f8fafc' }}>
                          <td style={{ padding: '4px 0', color: '#475569' }}>{new Date(p.date).toLocaleDateString('fr-FR')}</td>
                          <td style={{ padding: '4px 0', color: '#1e293b', fontWeight: 700, textTransform: 'uppercase' }}>{p.methode}</td>
                          <td style={{ padding: '4px 0', textAlign: 'right', color: '#059669', fontWeight: 900 }}>{(p.montant || 0).toLocaleString()} DT</td>
                        </tr>
                      ))}
                      <tr style={{ borderTop: '1px solid #1e293b' }}>
                        <td colSpan="2" style={{ padding: '5px 0', fontWeight: 900, color: '#1e293b', fontSize: '10px' }}>Total Versé</td>
                        <td style={{ padding: '5px 0', textAlign: 'right', fontWeight: 900, color: '#059669', fontSize: '11px' }}>{totalPaye.toLocaleString()} DT</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {/* Summary */}
              <div style={{ width: '220px', background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', flexShrink: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '6px' }}>
                  <span>Sous-total HT</span><span>{(facture?.montant_total || 0).toLocaleString()} DT</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '8px' }}>
                  <span>Taxes (0%)</span><span>0.000 DT</span>
                </div>
                <div style={{ height: '1px', background: '#cbd5e1', marginBottom: '8px' }}></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '6px' }}>
                  <span style={{ fontSize: '10px', fontWeight: 900, color: '#1e293b', textTransform: 'uppercase' }}>Total Net</span>
                  <span style={{ fontSize: '20px', fontWeight: 900, color: '#1e293b', fontStyle: 'italic' }}>{(facture?.montant_total || 0).toLocaleString()} DT</span>
                </div>
                {paiements.length > 0 && (
                  <>
                    <div style={{ height: '1px', background: '#e2e8f0', marginBottom: '6px' }}></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: 700, color: '#64748b' }}>
                      <span>Versé</span><span style={{ color: '#059669', fontWeight: 900 }}>{totalPaye.toLocaleString()} DT</span>
                    </div>
                    {(facture?.montant_total || 0) - totalPaye > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: 700, color: '#f59e0b', marginTop: '3px' }}>
                        <span>Reste</span><span>{((facture?.montant_total || 0) - totalPaye).toLocaleString()} DT</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Footer */}
            <div style={{ marginTop: '32px', borderTop: '1px solid #e2e8f0', paddingTop: '16px', textAlign: 'center' }}>
              <p style={{ fontSize: '11px', fontWeight: 900, color: '#1e293b', margin: '0 0 4px 0' }}>Merci de votre confiance !</p>
              <p style={{ fontSize: '8px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '3px', fontWeight: 900, margin: 0 }}>Plateforme de distribution alimentaire • Document Officiel</p>
            </div>
          </div>
        </div>

        {/* ========== SCREEN VIEW ========== */}
        {loading && (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center">
              <svg className="w-5 h-5 text-red-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span className="text-red-700">{error}</span>
            </div>
          </div>
        )}

        {facture && (
          <>
            {/* Header bar with PDF button */}
            <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex flex-col gap-1">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  📄 {facture.id_formate || 'FAC-N/A'}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {formatDate(facture.date_creation)}
                </p>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                {(() => {
                  const statutInfo = getStatutInfo(facture.statut);
                  return (
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest border shadow-sm ${statutInfo.color} border-current/10`}>
                      <span className="mr-1.5">{statutInfo.icon}</span>
                      {statutInfo.label}
                    </span>
                  );
                })()}
                <button
                  onClick={handleDownloadPDF}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl font-black text-[10px] uppercase shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all active:scale-95"
                >
                  <ArrowDownTrayIcon className="w-4 h-4" />
                  PDF
                </button>
              </div>
            </div>

            {/* Info grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-slate-800/40 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
                <h4 className="text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-5 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                  Informations générales
                </h4>
                <div className="space-y-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Date de création</span>
                    <span className="text-sm font-black text-slate-800 dark:text-slate-200">{formatDate(facture.date_creation)}</span>
                  </div>
                  <div className="flex flex-col gap-1 pt-4 border-t border-slate-100 dark:border-slate-700/50">
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Montant total</span>
                    <span className="text-2xl font-black text-brand-600 dark:text-brand-400 tracking-tight">{formatMontant(facture.montant_total)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-800/40 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
                <h4 className="text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-5 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                  Livraison associée
                </h4>
                <div className="space-y-4">
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Numéro</span>
                      <span className="text-sm font-black text-slate-800 dark:text-slate-200">
                        {livraison?.numero_livraison ? `#${livraison.numero_livraison}` : 'N/A'}
                      </span>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Statut</span>
                      <span className="text-[10px] font-black px-2.5 py-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 rounded-full uppercase tracking-tighter border border-slate-200 dark:border-slate-600">
                        {livraison?.statut || 'N/A'}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 pt-4 border-t border-slate-100 dark:border-slate-700/50">
                    {(() => {
                      const clientInfo = getClientInfo(commande);
                      return (
                        <>
                          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">{clientInfo.label}</span>
                          <div className="flex flex-col mt-0.5">
                            <span className="text-base font-black text-slate-800 dark:text-slate-200 truncate">{clientInfo.nom}</span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate mt-0.5">{clientInfo.adresse || '---'}</span>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </div>

            {/* Product lines */}
            {deliveryItems.length > 0 && (
              <div className="space-y-4">
                <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-widest px-1">Détail des produits</h4>
                
                {/* Desktop View */}
                <div className="hidden md:block overflow-hidden border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm">
                  <table className="w-full border-collapse">
                    <thead className="bg-slate-50 dark:bg-slate-900/50">
                      <tr className="border-b border-slate-200 dark:border-slate-700">
                        <th className="px-4 py-3 text-left text-[10px] font-black text-slate-500 uppercase tracking-widest">Produit</th>
                        <th className="px-4 py-3 text-right text-[10px] font-black text-slate-500 uppercase tracking-widest">Quantité</th>
                        <th className="px-4 py-3 text-right text-[10px] font-black text-slate-500 uppercase tracking-widest">Prix unit.</th>
                        <th className="px-4 py-3 text-right text-[10px] font-black text-slate-500 uppercase tracking-widest">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {deliveryItems.map((ligne, index) => {
                        const produit = ligne.produit || {};
                        const ligneCommande = (commande?.lignesCommande || []).find(lc => {
                          const pId = lc.produit?._id || lc.produit;
                          const match = pId === produit._id;
                          if (ligne.lot) {
                            const lId = lc.lot?._id || lc.lot;
                            return match && lId === ligne.lot._id;
                          }
                          return match && !lc.lot;
                        });
                        const price = ligneCommande?.prix_unitaire || produit.prix_unitaire || produit.prix_reference || 0;
                        const lot = ligne.lot;
                        const qteEnLots = lot && lot.quantite_unitaire ? Math.floor(ligne.quantite / lot.quantite_unitaire) : null;
                        const displayQte = qteEnLots !== null ? `${qteEnLots} ${lot.nom}` : `${ligne.quantite} u`;
                        const isEchec = ligne.statut_produit === 'ECHEC';
                        
                        // ✅ FIX: Le total doit toujours être (Quantité totale d'unités * Prix unitaire)
                        const total = isEchec ? 0 : (ligne.quantite * price);
                        
                        // ✅ Pour la cohérence visuelle: si on affiche "5 cardhouna", le prix doit être celui du cardhouna
                        const priceToDisplay = lot && lot.quantite_unitaire ? (price * lot.quantite_unitaire) : price;

                        return (
                          <tr key={index} className={`hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors ${isEchec ? 'opacity-50' : ''}`}>
                            <td className="px-4 py-3">
                              <div className="flex flex-col">
                                <span className={`text-sm font-bold text-slate-900 dark:text-white ${isEchec ? 'line-through' : ''}`}>
                                  {isEchec && <span className="text-red-500 mr-1">[ÉCHEC]</span>}
                                  {produit.nom || 'Produit inconnu'}
                                </span>
                                {lot && <span className="text-[10px] text-slate-400 font-medium">Lot: {lot.nom} (×{lot.quantite_unitaire})</span>}
                              </div>
                            </td>
                            <td className={`px-4 py-3 text-right text-sm font-bold text-slate-700 dark:text-slate-300 ${isEchec ? 'line-through' : ''}`}>{displayQte}</td>
                            <td className={`px-4 py-3 text-right text-sm font-bold text-slate-700 dark:text-slate-300 ${isEchec ? 'line-through' : ''}`}>{formatMontant(priceToDisplay)}</td>
                            <td className="px-4 py-3 text-sm font-black text-slate-900 dark:text-white text-right">
                              {formatMontant(total)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="bg-slate-50 dark:bg-slate-900/50">
                      <tr>
                        <td colSpan="3" className="px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Total:</td>
                        <td className="px-4 py-3 text-sm font-black text-brand-600 dark:text-brand-400 text-right underline underline-offset-4 decoration-2">
                          {formatMontant(facture.montant_total)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Mobile View */}
                <div className="md:hidden space-y-3">
                  {deliveryItems.map((ligne, index) => {
                    const produit = ligne.produit || {};
                    const ligneCommande = (commande?.lignesCommande || []).find(lc => {
                      const pId = lc.produit?._id || lc.produit;
                      const match = pId === produit._id;
                      if (ligne.lot) {
                        const lId = lc.lot?._id || lc.lot;
                        return match && lId === ligne.lot._id;
                      }
                      return match && !lc.lot;
                    });
                    const price = ligneCommande?.prix_unitaire || produit.prix_unitaire || produit.prix_reference || 0;
                    const lot = ligne.lot;
                    const qteEnLots = lot && lot.quantite_unitaire ? Math.floor(ligne.quantite / lot.quantite_unitaire) : null;
                    const displayQte = qteEnLots !== null ? `${qteEnLots} ${lot.nom}` : `${ligne.quantite} u`;
                    const isEchec = ligne.statut_produit === 'ECHEC';
                    
                    // ✅ FIX: Le total doit toujours être (Quantité totale d'unités * Prix unitaire)
                    const total = isEchec ? 0 : (ligne.quantite * price);
                    
                    // ✅ Pour la cohérence visuelle
                    const priceToDisplay = lot && lot.quantite_unitaire ? (price * lot.quantite_unitaire) : price;

                    return (
                      <div key={index} className={`bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm ${isEchec ? 'opacity-60 grayscale' : ''}`}>
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex flex-col gap-0.5">
                            <span className={`text-sm font-black text-slate-900 dark:text-white ${isEchec ? 'line-through' : ''}`}>
                              {produit.nom || 'Produit inconnu'}
                            </span>
                            {lot && <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Lot: {lot.nom} (×{lot.quantite_unitaire})</span>}
                          </div>
                          {isEchec && <span className="text-[9px] font-black px-2 py-0.5 bg-red-50 text-red-600 rounded-lg border border-red-100 uppercase tracking-widest">Échec</span>}
                        </div>
                        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-50 dark:border-slate-700/50">
                          <div className="flex flex-col">
                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Qté</span>
                            <span className="text-xs font-black text-slate-700 dark:text-slate-300">{displayQte}</span>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Unit.</span>
                            <span className="text-xs font-black text-slate-700 dark:text-slate-300">{formatMontant(priceToDisplay)}</span>
                          </div>
                          <div className="flex flex-col text-right">
                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Total</span>
                            <span className="text-xs font-black text-brand-600 dark:text-brand-400">{formatMontant(total)}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-black text-slate-500 uppercase tracking-widest">Total Facture</span>
                    <span className="text-lg font-black text-slate-900 dark:text-white">{formatMontant(facture.montant_total)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Payment history */}
            <div className="space-y-4">
              <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-widest px-1">Historique des paiements</h4>
              {paiements.length > 0 ? (
                <>
                  {/* Desktop View */}
                  <div className="hidden md:block overflow-hidden border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm">
                    <table className="w-full border-collapse">
                      <thead className="bg-slate-50 dark:bg-slate-900/50">
                        <tr className="border-b border-slate-200 dark:border-slate-700">
                          <th className="px-4 py-3 text-left text-[10px] font-black text-slate-500 uppercase tracking-widest">Date</th>
                          <th className="px-4 py-3 text-left text-[10px] font-black text-slate-500 uppercase tracking-widest">Méthode</th>
                          <th className="px-4 py-3 text-right text-[10px] font-black text-slate-500 uppercase tracking-widest">Montant</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {paiements.map((paiement, index) => (
                          <tr key={index} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                            <td className="px-4 py-3 text-sm font-bold text-slate-700 dark:text-slate-300">{formatDate(paiement.date)}</td>
                            <td className="px-4 py-3 text-sm font-black text-slate-900 dark:text-white uppercase tracking-tighter">
                              {paiement.methode === 'ESPECES' ? '💶 Espèces' :
                                paiement.methode === 'CHEQUE' ? '✍️ Chèque' :
                                  paiement.methode === 'VIREMENT' ? '🏦 Virement' :
                                    paiement.methode === 'CARTE' ? '💳 Carte' :
                                      `💰 ${paiement.methode}`}
                            </td>
                            <td className="px-4 py-3 text-sm font-black text-emerald-600 dark:text-emerald-400 text-right">
                              {formatMontant(paiement.montant)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-700">
                        <tr>
                          <td colSpan="2" className="px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Total payé:</td>
                          <td className="px-4 py-3 text-sm font-black text-indigo-600 dark:text-indigo-400 text-right underline underline-offset-4 decoration-2">
                            {formatMontant(totalPaye)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  {/* Mobile View */}
                  <div className="md:hidden space-y-3">
                    {paiements.map((paiement, index) => (
                      <div key={index} className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex justify-between items-center">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-xs font-black text-slate-900 dark:text-white">{formatDate(paiement.date)}</span>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                             {paiement.methode === 'ESPECES' ? 'Espèces' : paiement.methode === 'CHEQUE' ? 'Chèque' : paiement.methode === 'VIREMENT' ? 'Virement' : paiement.methode === 'CARTE' ? 'Carte' : paiement.methode}
                          </span>
                        </div>
                        <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">{formatMontant(paiement.montant)}</span>
                      </div>
                    ))}
                    <div className="bg-emerald-50 dark:bg-emerald-900/20 p-4 rounded-xl border border-emerald-100 dark:border-emerald-800/50 flex justify-between items-center">
                      <span className="text-xs font-black text-emerald-700 dark:text-emerald-400 uppercase tracking-widest">Total Payé</span>
                      <span className="text-lg font-black text-emerald-700 dark:text-emerald-300">{formatMontant(totalPaye)}</span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="bg-slate-50 dark:bg-slate-900/50 p-8 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center">
                  <span className="text-3xl mb-2 opacity-50">📂</span>
                  <p className="text-sm text-slate-500 dark:text-slate-400 font-bold tracking-tight">
                    Aucun paiement enregistré pour le moment.
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};

export default FactureModal;