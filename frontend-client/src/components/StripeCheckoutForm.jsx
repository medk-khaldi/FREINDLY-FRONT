import React, { useState } from 'react';
import { useStripe, useElements, PaymentElement } from '@stripe/react-stripe-js';

const StripeCheckoutForm = ({ totalTnd, totalEur, onSubmitSuccess, onClose }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [errorMessage, setErrorMessage] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [elementReady, setElementReady] = useState(false);
  const [elementError, setElementError] = useState(null);

  const formatPrice = (price) => {
    return parseFloat(price).toFixed(3).replace('.', ',');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!stripe || !elements || !elementReady) {
      setErrorMessage("Le formulaire de paiement n'est pas encore prêt. Veuillez patienter.");
      return;
    }

    setIsProcessing(true);
    setErrorMessage('');

    try {
      // Confirm the payment using the payment element
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          // No return_url needed if we handle post-payment processing locally
        },
        redirect: 'if_required',
      });

      if (error) {
        setErrorMessage(error.message || "Une erreur est survenue lors du paiement.");
        setIsProcessing(false);
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        // Payment succeeded, now notify the parent component to call /confirm API
        await onSubmitSuccess(paymentIntent.id);
      } else {
        setErrorMessage("Le statut du paiement n'a pas pu être validé. Veuillez réessayer.");
        setIsProcessing(false);
      }
    } catch (err) {
      console.error("❌ Erreur de confirmation Stripe:", err);
      setErrorMessage("Une erreur imprévue est survenue. Veuillez réessayer.");
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[99999] overflow-y-auto bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-lg shadow-[0_25px_60px_-15px_rgba(0,0,0,0.3)] border border-slate-100 overflow-hidden relative transform transition-all duration-300 animate-in fade-in-50 zoom-in-95">
        {/* Sleek Top Banner */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-blue-500 via-purple-600 to-indigo-600"></div>

        {/* Header */}
        <div className="px-6 pt-8 pb-4 flex items-center justify-between border-b border-slate-100">
          <div>
            <h3 className="text-xl font-extrabold text-slate-950 flex items-center gap-2">
              <span className="text-xl">💳</span>
              Paiement Sécurisé
            </h3>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Stripe Card Checkout</p>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-50 border border-slate-100 hover:bg-rose-50 hover:text-rose-600 transition-colors flex items-center justify-center text-slate-400 text-lg font-bold"
            disabled={isProcessing}
          >
            ✕
          </button>
        </div>

        {/* Payment Summary */}
        <div className="mx-6 my-4 p-5 bg-gradient-to-br from-slate-50 to-blue-50/20 rounded-2xl border border-slate-100 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Montant de la commande</span>
            <span className="text-2xl font-black text-blue-950 mt-1">
              {formatPrice(totalTnd)} <span className="text-sm font-black text-blue-500">DT</span>
            </span>
          </div>
          <div className="flex flex-col items-end text-right border-l border-slate-200 pl-6">
            <span className="text-[10px] font-black text-purple-400 uppercase tracking-widest">Conversion Stripe (EUR)</span>
            <span className="text-xl font-extrabold text-purple-950 mt-1">
              {totalEur.toFixed(2)} <span className="text-sm font-bold text-purple-600">€</span>
            </span>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="px-6 pb-8 space-y-6">
          <div className="min-h-[220px] p-4 border-2 border-slate-100 rounded-2xl bg-slate-50/50">
            {/* Loading skeleton while PaymentElement loads */}
            {!elementReady && !elementError && (
              <div className="flex flex-col items-center justify-center py-8 gap-3">
                <div className="w-8 h-8 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
                <p className="text-xs font-bold text-slate-400">Chargement du formulaire sécurisé...</p>
              </div>
            )}

            {/* PaymentElement error state */}
            {elementError && (
              <div className="flex flex-col items-center justify-center py-6 gap-3">
                <span className="text-3xl">⚠️</span>
                <p className="text-sm font-bold text-rose-600 text-center">Impossible de charger le formulaire de paiement</p>
                <p className="text-xs text-slate-400 text-center max-w-xs">{elementError}</p>
                <button 
                  type="button" 
                  onClick={onClose}
                  className="mt-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-600 transition-colors"
                >
                  Fermer et réessayer
                </button>
              </div>
            )}

            <div style={{ display: elementError ? 'none' : 'block' }}>
              <PaymentElement 
                options={{ layout: 'tabs' }}
                onReady={() => setElementReady(true)}
                onLoadError={(event) => {
                  console.error("❌ PaymentElement load error:", event);
                  setElementError("Le service de paiement est temporairement indisponible. Veuillez réessayer dans quelques instants.");
                }}
              />
            </div>
          </div>

          {errorMessage && (
            <div className="p-4 bg-rose-50 border border-rose-100 rounded-xl flex items-center gap-3">
              <span className="text-lg">🚨</span>
              <p className="text-xs font-bold text-rose-600 leading-normal">{errorMessage}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed text-slate-600 rounded-2xl font-black text-sm uppercase tracking-wider transition-all"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={!stripe || isProcessing || !elementReady || !!elementError}
              className="flex-[2] py-4 bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-2xl font-black text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2.5 shadow-lg shadow-blue-100 border-b-4 border-indigo-900/30"
            >
              {isProcessing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Traitement...</span>
                </>
              ) : (
                <>
                  <span>Payer {totalEur.toFixed(2)} €</span>
                </>
              )}
            </button>
          </div>

          <p className="text-[10px] text-slate-400 text-center font-medium">
            🔒 Vos données de paiement sont cryptées et traitées de manière 100% sécurisée selon la norme PCI-DSS par Stripe.
          </p>
        </form>
      </div>
    </div>
  );
};

export default StripeCheckoutForm;
