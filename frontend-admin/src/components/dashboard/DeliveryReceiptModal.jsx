import React, { useRef } from 'react';
import { 
  XMarkIcon, 
  ArrowDownTrayIcon,
  ShoppingBagIcon
} from '@heroicons/react/24/outline';
import html2pdf from 'html2pdf.js';
import { getImageUrl } from '../../utils/imageUtils';
import CodeBadge from '../common/CodeBadge';
import { calculateLivraisonTotal } from '../../utils/livraisonUtils';
import LivraisonDetailContent from './LivraisonDetailContent';

const DeliveryReceiptModal = ({ isOpen, onClose, livraison }) => {
  const invoiceRef = useRef();
  
  if (!isOpen || !livraison) return null;


  const handleDownloadPDF = async () => {
    const element = invoiceRef.current;
    // Temporarily show the element off-screen for html2canvas to measure it
    const wrapper = element.parentElement;
    wrapper.style.display = 'block';
    wrapper.style.position = 'fixed';
    wrapper.style.left = '-9999px';
    wrapper.style.top = '0';
    
    const opt = {
      margin: [8, 8, 8, 8],
      filename: `Facture_${livraison.numero_livraison || 'LIV'}.pdf`,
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
      // Re-hide the element
      wrapper.style.display = 'none';
      wrapper.style.position = '';
      wrapper.style.left = '';
      wrapper.style.top = '';
    }
  };

  const deliveryItems = livraison.lignesLivraison || [];
  const chauffeur = livraison.voyage?.chauffeur;
  const dateObj = new Date(livraison.date_livraison || livraison.date_creation);
  const formattedDate = dateObj.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  const formattedTime = dateObj.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  // Compute payment methods for PDF
  const pdfPaymentMethods = livraison.paiements && livraison.paiements.length > 0 
    ? [...new Set(livraison.paiements.map(p => p.methode))].join(', ')
    : (livraison.statut_paiement === 'NON_PAYEE' ? '---' : (livraison.methode_paiement || 'ESPECES'));
  
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-slate-900/40 backdrop-blur-md animate-fade-in print:bg-white print:p-0">
      
      {/* 📄 Professional Invoice Template — rendered off-screen for PDF capture */}
      <div style={{ display: 'none' }}>
        <div 
          id="invoice-print-area" 
          ref={invoiceRef} 
          style={{
            width: '680px',
            padding: '40px',
            background: '#fff',
            fontFamily: 'Arial, Helvetica, sans-serif',
            color: '#1e293b',
            boxSizing: 'border-box',
            overflow: 'hidden'
          }}
        >
          {/* Header */}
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
              <p style={{ fontSize: '14px', fontWeight: 900, color: '#1e293b', margin: 0 }}>FACTURE N° {livraison.numero_livraison || 'LIV-0000'}</p>
              <p style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', margin: '2px 0 0 0', textTransform: 'uppercase' }}>Date : {formattedDate}</p>
              <p style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', margin: '2px 0 0 0', textTransform: 'uppercase' }}>Heure : {formattedTime}</p>
            </div>
          </div>

          {/* Client & Shipping Info */}
          <div style={{ display: 'flex', gap: '24px', marginBottom: '28px' }}>
            <div style={{ flex: 1, background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '9px', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '8px', fontStyle: 'italic' }}>Facturé à (Client)</h3>
              <p style={{ fontSize: '15px', fontWeight: 900, color: '#1e293b', margin: '0 0 4px 0' }}>{livraison.commande?.pointDeVente?.nom || 'Client Externe'}</p>
              <div style={{ fontSize: '10px', color: '#475569', lineHeight: '1.6' }}>
                <p style={{ margin: 0 }}>{livraison.commande?.pointDeVente?.adresse || 'Adresse non renseignée'}</p>
                <p style={{ margin: 0 }}>Tél : {livraison.commande?.pointDeVente?.telephone || '---'}</p>
                <p style={{ margin: 0 }}>Email : {livraison.commande?.pointDeVente?.email || '---'}</p>
              </div>
            </div>
            <div style={{ flex: 1, padding: '16px' }}>
              <h3 style={{ fontSize: '9px', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '8px', fontStyle: 'italic' }}>Détails Logistiques</h3>
              <table style={{ width: '100%', fontSize: '11px', fontWeight: 700, color: '#334155' }}>
                <tbody>
                  <tr><td style={{ padding: '3px 0' }}>Chauffeur :</td><td style={{ textAlign: 'right', color: '#1e293b' }}>{chauffeur?.utilisateur?.username || '---'}</td></tr>
                  <tr><td style={{ padding: '3px 0' }}>Statut :</td><td style={{ textAlign: 'right', color: '#059669', textTransform: 'uppercase' }}>{livraison.statut_paiement || 'EN ATTENTE'}</td></tr>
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
                const price = produit.prix_reference || 0;
                // Calculate quantity considering lot system
                const lot = item.lot;
                const qteEnLots = lot && lot.quantite_unitaire ? Math.floor(item.quantite / lot.quantite_unitaire) : null;
                const displayQte = qteEnLots !== null ? `${qteEnLots} ${lot.nom} (×${lot.quantite_unitaire})` : `${item.quantite}`;
                const qtePourPrix = lot && lot.quantite_unitaire ? (item.quantite / lot.quantite_unitaire) : item.quantite;
                const isEchec = item.statut_produit === 'ECHEC';
                const total = isEchec ? 0 : (qtePourPrix * price);

                return (
                  <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9', opacity: isEchec ? 0.5 : 1 }}>
                    <td style={{ padding: '10px 0' }}>
                      <p style={{ fontSize: '12px', fontWeight: 900, color: '#1e293b', margin: 0, textDecoration: isEchec ? 'line-through' : 'none' }}>
                        {isEchec && <span style={{ color: '#ef4444', marginRight: '4px' }}>[ÉCHEC]</span>}
                        {produit.nom || 'Produit inconnu'}
                      </p>
                      <p style={{ fontSize: '9px', color: '#94a3b8', fontWeight: 700, margin: '2px 0 0 0' }}>
                        {lot ? `Lot: ${lot.nom} (×${lot.quantite_unitaire} ${produit.unite?.nom || 'u'})` : `Unité : ${produit.unite?.nom || 'unité'}`}
                      </p>
                    </td>
                    <td style={{ padding: '10px 0', textAlign: 'center', fontSize: '12px', fontWeight: 900, color: '#334155', textDecoration: isEchec ? 'line-through' : 'none' }}>{displayQte}</td>
                    <td style={{ padding: '10px 0', textAlign: 'right', fontSize: '12px', fontWeight: 700, color: '#334155', textDecoration: isEchec ? 'line-through' : 'none' }}>{price.toLocaleString()} DT</td>
                    <td style={{ padding: '10px 0', textAlign: 'right', fontSize: '12px', fontWeight: 900, color: '#1e293b' }}>{total.toLocaleString()} DT</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Totals Section */}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <div style={{ width: '240px', background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '6px' }}>
                <span>Sous-total HT</span>
                <span>{(calculateLivraisonTotal(livraison) || 0).toLocaleString()} DT</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '8px' }}>
                <span>Taxes (0%)</span>
                <span>0.000 DT</span>
              </div>
              <div style={{ height: '1px', background: '#cbd5e1', marginBottom: '8px' }}></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style={{ fontSize: '10px', fontWeight: 900, color: '#1e293b', textTransform: 'uppercase' }}>Total Net</span>
                <span style={{ fontSize: '20px', fontWeight: 900, color: '#1e293b', fontStyle: 'italic' }}>{(calculateLivraisonTotal(livraison) || 0).toLocaleString()} DT</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div style={{ marginTop: '40px', borderTop: '1px solid #e2e8f0', paddingTop: '20px', textAlign: 'center' }}>
            <p style={{ fontSize: '11px', fontWeight: 900, color: '#1e293b', margin: '0 0 4px 0' }}>Merci de votre confiance !</p>
            <p style={{ fontSize: '8px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '3px', fontWeight: 900, margin: 0 }}>Plateforme de distribution alimentaire • Document Officiel</p>
          </div>
        </div>
      </div>

      <style>
        {`
          @media print {
            body * {
              visibility: hidden;
            }
            #invoice-print-area, #invoice-print-area * {
              visibility: visible;
            }
            #invoice-print-area {
              position: fixed;
              left: 0;
              top: 0;
              width: 100%;
              height: 100%;
              background: white;
              padding: 0;
              margin: 0;
            }
          }
        `}
      </style>

      {/* Screen View (The Modal) */}
      <div id="receipt-modal-content" className="bg-white dark:bg-slate-800 w-full max-w-2xl sm:rounded-3xl shadow-2xl border-x sm:border border-white dark:border-slate-700 overflow-hidden flex flex-col print:hidden shadow-none rounded-none transition-colors duration-300 relative max-h-[95vh]">
        
        {/* Header Section */}
        <div className="px-4 sm:px-8 py-4 sm:py-6 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-colors">
          <div className="flex items-center gap-3 sm:gap-4 w-full sm:w-auto">
            <div className="h-12 w-12 bg-emerald-100 dark:bg-emerald-900/30 rounded-2xl flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <ShoppingBagIcon className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">Détails de Livraison</h2>
              <div className="flex items-center gap-2 mt-1">
                <CodeBadge item={livraison} type="LIV" size="xs" />
              </div>
            </div>
          </div>
          
          <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-700 sm:print:hidden">
            <button 
              onClick={handleDownloadPDF}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl font-black text-[10px] uppercase shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all active:scale-95"
            >
              <ArrowDownTrayIcon className="w-4 h-4" />
              PDF
            </button>
            <button 
              onClick={onClose}
              className="p-2.5 bg-white dark:bg-slate-800 text-slate-500 hover:text-rose-600 hover:shadow-md border border-slate-200 dark:border-slate-700 rounded-xl transition-all active:scale-95"
              title="Fermer"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto flex-1">
          <div className="p-4 sm:p-8">
            <LivraisonDetailContent livraison={livraison} />
          </div>
        </div>

        {/* Footer actions / Status bar */}
        <div className="px-8 py-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-700 text-center transition-colors">
          <p className="text-[9px] text-slate-400 font-black uppercase tracking-[0.4em]">Plateforme de distribution alimentaire</p>
        </div>
      </div>
    </div>
  );
};

export default DeliveryReceiptModal;
