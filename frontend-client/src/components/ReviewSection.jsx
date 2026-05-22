import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import avisService from '../services/avisService';
import StarRating from './StarRating';
import { useToast } from '../contexts/ToastContext';
import { useLoading } from '../contexts/LoadingContext';

const ReviewSection = ({ produitId }) => {
  const { user: client } = useAuth();
  const { toast } = useToast();
  const { startLoading, stopLoading } = useLoading();
  
  const [avis, setAvis] = useState([]);
  const [stats, setStats] = useState(null);
  const [myReview, setMyReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('recent');
  
  const [showForm, setShowForm] = useState(false);
  const [formNote, setFormNote] = useState(5);
  const [formCommentaire, setFormCommentaire] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [avisRes, statsRes] = await Promise.all([
        avisService.getByProduct(produitId, sort),
        avisService.getStats(produitId)
      ]);
      setAvis(avisRes);
      setStats(statsRes);
      
      if (client) {
        try {
          const myRes = await avisService.getMyReview(produitId);
          setMyReview(myRes);
          setFormNote(myRes.note);
          setFormCommentaire(myRes.commentaire || '');
        } catch (e) {
          setMyReview(null);
        }
      }
    } catch (error) {
      console.error("Erreur chargement avis:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [produitId, sort, client]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    startLoading("Envoi de votre avis...");
    setSubmitting(true);
    try {
      if (myReview) {
        await avisService.update(myReview._id, { note: formNote, commentaire: formCommentaire });
      } else {
        await avisService.create({ produitId, note: formNote, commentaire: formCommentaire });
      }
      setShowForm(false);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Erreur lors de la publication");
    } finally {
      setSubmitting(false);
      stopLoading();
    }
  };

  const handleDelete = async () => {
    const confirmed = await toast.confirm("Supprimer votre avis ?");
    if (!confirmed) return;
    startLoading("Suppression de l'avis...");
    try {
      await avisService.delete(myReview._id);
      setMyReview(null);
      setFormNote(5);
      setFormCommentaire('');
      fetchData();
    } catch (error) {
      toast.error("Erreur lors de la suppression");
    } finally {
      stopLoading();
    }
  };

  const getRelativeDate = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return "Aujourd'hui";
    if (days === 1) return "Hier";
    if (days < 30) return `Il y a ${days} jours`;
    return date.toLocaleDateString('fr-FR');
  };

  if (loading && !stats) {
    return <div className="py-12 text-center text-gray-400">Chargement des avis...</div>;
  }

  return (
    <div className="mt-10 sm:mt-16 space-y-8 sm:space-y-12 pb-10 sm:pb-16 border-b border-gray-100">
      {/* Stats Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        <div className="lg:col-span-2">
          <h2 className="text-xl sm:text-2xl font-black text-gray-900 uppercase tracking-tight mb-6 sm:mb-8">Avis clients</h2>
          
          <div className="bg-white p-6 sm:p-8 rounded-[24px] sm:rounded-[32px] shadow-lg shadow-gray-100 border border-gray-100 flex flex-col md:flex-row gap-8 sm:gap-12 items-center">
            {/* Average */}
            <div className="text-center md:border-r border-gray-100 md:pr-12">
              <div className="text-4xl sm:text-6xl font-black text-blue-900 mb-1 sm:mb-2">
                {stats?.moyenneNote?.toFixed(1) || "0.0"}
              </div>
              <div className="flex justify-center mb-1 sm:mb-2 scale-90 sm:scale-100">
                <StarRating rating={Math.round(stats?.moyenneNote || 0)} size="md" />
              </div>
              <div className="text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest">
                {stats?.nombreTotal || 0} avis au total
              </div>
            </div>

            {/* Distribution */}
            <div className="flex-1 w-full space-y-3">
              {[5, 4, 3, 2, 1].map(note => {
                const count = stats?.repartitionNotes?.[note] || 0;
                const percent = stats?.nombreTotal > 0 ? (count / stats.nombreTotal) * 100 : 0;
                return (
                  <div key={note} className="flex items-center gap-4">
                    <span className="text-xs font-black text-gray-500 w-6">{note}★</span>
                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-amber-400 rounded-full transition-all duration-1000" 
                        style={{ width: `${percent}%` }}
                      ></div>
                    </div>
                    <span className="text-xs font-bold text-gray-400 w-8">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Action Card */}
        <div className="flex flex-col justify-end">
          <div className="bg-blue-600 p-6 sm:p-8 rounded-[24px] sm:rounded-[32px] shadow-xl shadow-blue-100 text-white flex flex-col h-full justify-center">
            <h3 className="text-lg sm:text-xl font-black mb-1 sm:mb-2 text-center sm:text-left">Votre opinion compte</h3>
            <p className="text-blue-100 text-xs sm:text-sm mb-4 sm:mb-6 leading-relaxed text-center sm:text-left">
              Partagez votre expérience avec la communauté.
            </p>
            
            {!client ? (
              <Link 
                to="/login" 
                className="w-full py-4 bg-white text-blue-600 rounded-2xl font-black uppercase tracking-wider text-center text-sm shadow-lg hover:bg-blue-50 transition-colors"
              >
                Se connecter
              </Link>
            ) : myReview ? (
              <div className="space-y-3">
                <div className="bg-blue-700/50 p-4 rounded-2xl border border-blue-500/30 flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black uppercase text-blue-200">Ma note</span>
                    <span className="text-lg font-black">{myReview.note}/5</span>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setShowForm(true)}
                      className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                      </svg>
                    </button>
                    <button 
                      onClick={handleDelete}
                      className="p-2 bg-white/10 hover:bg-rose-500 rounded-xl transition-colors"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button 
                onClick={() => setShowForm(true)}
                className="w-full py-4 bg-white text-blue-600 rounded-2xl font-black uppercase tracking-wider text-sm shadow-lg hover:bg-blue-50 transition-colors"
              >
                Donner mon avis
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Review List */}
      <div className="space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <h3 className="text-lg sm:text-xl font-black text-gray-900 uppercase tracking-tight">
            Commentaires ({avis.length})
          </h3>
          <div className="flex bg-gray-100 p-1 rounded-xl w-full sm:w-auto">
            <button 
              onClick={() => setSort('recent')}
              className={`flex-1 sm:flex-none px-4 py-2 text-[10px] font-black uppercase rounded-lg transition-all ${sort === 'recent' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Récents
            </button>
            <button 
              onClick={() => setSort('note')}
              className={`flex-1 sm:flex-none px-4 py-2 text-[10px] font-black uppercase rounded-lg transition-all ${sort === 'note' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Mieux notés
            </button>
          </div>
        </div>

        {avis.length === 0 ? (
          <div className="bg-white p-12 rounded-[32px] border border-dashed border-gray-200 text-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-300">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
              </svg>
            </div>
            <h4 className="text-gray-900 font-black uppercase text-sm mb-1">Aucun avis pour le moment</h4>
            <p className="text-gray-400 text-xs">Soyez le premier à partager votre expérience.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {avis.map(item => (
              <div key={item._id} className="bg-white p-6 rounded-[32px] shadow-sm border border-gray-100 flex flex-col h-full">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600 font-black text-sm uppercase">
                      {item.userModel === 'PointDeVente' ? (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 21V10.5m0 10.5h4.5A2.25 2.25 0 0020.25 18.75V10.5m-6.75 10.5h-1.5m1.5 0v-4.5m-3 4.5h-4.5A2.25 2.25 0 013 18.75V10.5m10.5 0V7.5L12 6M13.5 10.5H21m-7.5 0H3m0 0V7.5L12 6M12 6l3.75 3.75M12 6L8.25 9.75" />
                        </svg>
                      ) : (
                        `${item.client?.prenom?.[0] || ''}${item.client?.nom?.[0] || ''}`
                      )}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-black text-gray-900 leading-none mb-1 flex items-center gap-2">
                        {item.userModel === 'PointDeVente' ? (
                          <>
                            {item.client?.nom}
                            <span className="text-[9px] bg-blue-100 px-1.5 py-0.5 rounded text-blue-700 uppercase tracking-tighter">Pro</span>
                          </>
                        ) : (
                          `${item.client?.prenom} ${item.client?.nom?.[0]}.`
                        )}
                      </span>
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                        {getRelativeDate(item.createdAt)}
                      </span>
                    </div>
                  </div>
                  <StarRating rating={item.note} size="sm" />
                </div>
                {item.commentaire && (
                  <p className="text-sm text-gray-600 leading-relaxed italic flex-1">
                    "{item.commentaire}"
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300"
            onClick={() => !submitting && setShowForm(false)}
          ></div>
          <form 
            onSubmit={handleSubmit}
            className="relative bg-white w-full max-w-lg rounded-[40px] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
          >
            <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h3 className="text-xl font-black text-gray-900 uppercase tracking-tight">
                {myReview ? "Modifier mon avis" : "Laisser un avis"}
              </h3>
              <button 
                type="button"
                onClick={() => setShowForm(false)}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-white shadow-sm border border-gray-100 text-gray-400 hover:text-gray-900"
                disabled={submitting}
              >×</button>
            </div>

            <div className="p-8 space-y-8">
              <div className="text-center">
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-6">Quelle note donnez-vous ?</label>
                <div className="flex justify-center">
                  <StarRating 
                    rating={formNote} 
                    size="lg" 
                    interactive={true} 
                    onRate={setFormNote} 
                  />
                </div>
                <div className="mt-2 text-sm font-black text-blue-600 uppercase tracking-wider h-6">
                  {formNote === 5 && "Excellent !"}
                  {formNote === 4 && "Très bon"}
                  {formNote === 3 && "Correct"}
                  {formNote === 2 && "Décevant"}
                  {formNote === 1 && "Très mauvais"}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4">Votre commentaire (optionnel)</label>
                <textarea 
                  value={formCommentaire}
                  onChange={(e) => setFormCommentaire(e.target.value)}
                  className="w-full bg-gray-50 border-2 border-gray-100 rounded-3xl p-6 text-sm font-medium focus:ring-0 focus:border-blue-500 transition-all"
                  rows="4"
                  placeholder="Partagez les points forts ou faibles de ce produit..."
                  maxLength={1000}
                ></textarea>
                <div className="text-right text-[10px] font-bold text-gray-400 mt-2">
                  {formCommentaire.length} / 1000
                </div>
              </div>

              <button 
                type="submit"
                disabled={submitting}
                className={`w-full py-5 rounded-[24px] font-black uppercase tracking-[0.15em] text-sm shadow-xl transition-all active:scale-95 flex items-center justify-center gap-3 ${submitting ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-100'}`}
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                    <span>Envoi en cours...</span>
                  </>
                ) : (
                  <span>{myReview ? "Mettre à jour" : "Publier l'avis"}</span>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default ReviewSection;
