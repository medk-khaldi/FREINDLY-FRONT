import React, { useState, useEffect } from 'react';
import slideService from '../../services/slideService';
import { 
    RectangleGroupIcon, 
    PlusIcon, 
    TrashIcon, 
    PencilSquareIcon,
    ArrowUpIcon,
    ArrowDownIcon,
    EyeIcon,
    EyeSlashIcon,
    PhotoIcon,
    ArrowPathIcon,
    ChevronRightIcon
} from '@heroicons/react/24/outline';
import Modal from '../common/Modal';
import { getImageUrl } from '../../utils/imageUtils';

const SliderManagement = ({ showMessage }) => {
    const [slides, setSlides] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingSlide, setEditingSlide] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);
    const [imageFile, setImageFile] = useState(null);
    const [formData, setFormData] = useState({
        titre: '',
        sousTitre: '',
        badge: '',
        lienBouton: '/search',
        texteBouton: "Découvrir l'offre",
        ordre: 0,
        actif: true,
        imagePosition: 50
    });

    const fetchSlides = async () => {
        setLoading(true);
        try {
            const data = await slideService.getAllSlides();
            setSlides(data);
        } catch (err) {
            showMessage("❌ Erreur lors du chargement des slides");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSlides();
    }, []);

    const handleOpenAddModal = () => {
        setEditingSlide(null);
        setFormData({
            titre: '',
            sousTitre: '',
            badge: '',
            lienBouton: '/search',
            texteBouton: "Découvrir l'offre",
            ordre: slides.length,
            actif: true,
            imagePosition: 50
        });
        setPreviewImage(null);
        setImageFile(null);
        setShowModal(true);
    };

    const handleOpenEditModal = (slide) => {
        setEditingSlide(slide);
        setFormData({
            titre: slide.titre || '',
            sousTitre: slide.sousTitre || '',
            badge: slide.badge || '',
            lienBouton: slide.lienBouton || '/search',
            texteBouton: slide.texteBouton || "Découvrir l'offre",
            ordre: slide.ordre || 0,
            actif: slide.actif,
            imagePosition: slide.imagePosition || 50
        });
        setPreviewImage(getImageUrl(slide.image));
        setImageFile(null);
        setShowModal(true);
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreviewImage(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!imageFile && !editingSlide) {
            showMessage("⚠️ Une image de fond est requise");
            return;
        }

        const data = new FormData();
        Object.keys(formData).forEach(key => {
            data.append(key, formData[key]);
        });
        if (imageFile) {
            data.append('image', imageFile);
        }

        try {
            if (editingSlide) {
                await slideService.updateSlide(editingSlide._id, data);
                showMessage("✅ Slide modifié avec succès");
            } else {
                await slideService.createSlide(data);
                showMessage("✅ Slide créé avec succès");
            }
            setShowModal(false);
            fetchSlides();
        } catch (err) {
            showMessage("❌ " + (err.response?.data?.message || "Erreur lors de l'enregistrement"));
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce slide ?")) return;
        try {
            await slideService.deleteSlide(id);
            showMessage("✅ Slide supprimé");
            fetchSlides();
        } catch (err) {
            showMessage("❌ Erreur lors de la suppression");
        }
    };

    const toggleActif = async (slide) => {
        try {
            await slideService.toggleStatus(slide._id);
            showMessage(`✅ Slide ${!slide.actif ? 'activé' : 'désactivé'}`);
            fetchSlides();
        } catch (err) {
            showMessage("❌ Erreur lors du basculement du statut");
        }
    };

    const moveSlide = async (index, direction) => {
        const newSlides = [...slides];
        const targetIndex = index + direction;
        
        if (targetIndex < 0 || targetIndex >= newSlides.length) return;

        // Swap
        const temp = newSlides[index];
        newSlides[index] = newSlides[targetIndex];
        newSlides[targetIndex] = temp;

        // Prepare orders for backend
        const orders = newSlides.map((s, i) => ({ id: s._id, ordre: i }));
        
        try {
            await slideService.reorderSlides(orders);
            setSlides(newSlides);
        } catch (err) {
            showMessage("❌ Erreur lors du changement d'ordre");
        }
    };

    if (loading && slides.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center p-20 space-y-4">
                <ArrowPathIcon className="w-12 h-12 text-brand-500 animate-spin" />
                <p className="text-gray-500 font-bold">Chargement du configurateur...</p>
            </div>
        );
    }

    return (
        <div className="p-6 max-w-7xl mx-auto">
            {/* Header Section */}
            <div className="relative mb-8 p-6 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden">
                <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 bg-brand-500/5 rounded-full blur-3xl"></div>
                <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="space-y-1">
                        <h2 className="text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
                            <RectangleGroupIcon className="w-8 h-8 text-brand-600 drop-shadow-sm" />
                            Configuration du Slider Marketplace
                        </h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                            Gérez les bannières publicitaires et les offres mises en avant sur la page d'accueil du marketplace.
                        </p>
                    </div>
                    <button 
                        onClick={handleOpenAddModal}
                        className="w-full md:w-auto flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 rounded-2xl font-bold transition-all shadow-lg shadow-brand-200 dark:shadow-none active:scale-95"
                    >
                        <PlusIcon className="w-6 h-6" />
                        Ajouter un Slide
                    </button>
                </div>
            </div>

            {/* Slides List */}
            {slides.length === 0 ? (
                <div className="bg-white dark:bg-slate-800 rounded-3xl p-20 border-2 border-dashed border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center text-center">
                    <div className="w-20 h-20 bg-slate-50 dark:bg-slate-900 rounded-2xl flex items-center justify-center text-slate-300 dark:text-slate-700 mb-6">
                        <PhotoIcon className="w-12 h-12" />
                    </div>
                    <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">Aucun slide configuré</h3>
                    <p className="text-slate-500 dark:text-slate-400 max-w-xs font-medium">Créez votre première bannière pour dynamiser votre marketplace.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {slides.map((slide, index) => (
                        <div key={slide._id} className={`group bg-white dark:bg-slate-800 rounded-3xl border-2 transition-all overflow-hidden flex flex-col md:flex-row items-center gap-6 p-4 ${slide.actif ? 'border-slate-100 dark:border-slate-700 hover:border-brand-200 dark:hover:border-brand-900 shadow-sm hover:shadow-xl' : 'border-slate-50 dark:border-slate-800 opacity-60 grayscale'}`}>
                            {/* Image Preview */}
                            <div className="relative w-full md:w-64 h-36 rounded-2xl overflow-hidden shadow-inner bg-slate-100 dark:bg-slate-900 flex-shrink-0">
                                <img 
                                    src={getImageUrl(slide.image)} 
                                    alt={slide.titre}
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                />
                                {slide.badge && (
                                    <span className="absolute top-2 left-2 px-2 py-1 bg-brand-600 text-white text-[10px] font-black uppercase rounded-lg shadow-lg">
                                        {slide.badge}
                                    </span>
                                )}
                            </div>

                            {/* Info */}
                            <div className="flex-1 min-w-0 text-center md:text-left">
                                <div className="flex items-center justify-center md:justify-start gap-3 mb-1">
                                    <h3 className="text-xl font-black text-slate-900 dark:text-white truncate">{slide.titre}</h3>
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest ${slide.actif ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'}`}>
                                        {slide.actif ? 'Actif' : 'Inactif'}
                                    </span>
                                </div>
                                <p className="text-sm font-bold text-slate-500 dark:text-slate-400 line-clamp-1 mb-3">{slide.sousTitre || 'Pas de sous-titre'}</p>
                                <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
                                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400">
                                        <ChevronRightIcon className="w-4 h-4" />
                                        Bouton: <span className="text-slate-700 dark:text-slate-300">{slide.texteBouton}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400">
                                        <ChevronRightIcon className="w-4 h-4" />
                                        Lien: <span className="text-slate-700 dark:text-slate-300">{slide.lienBouton}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex md:flex-col items-center gap-2 border-t md:border-t-0 md:border-l border-slate-100 dark:border-slate-700 pt-4 md:pt-0 md:pl-6 w-full md:w-auto">
                                <div className="flex items-center gap-1">
                                    <button 
                                        onClick={() => moveSlide(index, -1)}
                                        disabled={index === 0}
                                        className="p-2 text-slate-400 hover:text-brand-600 disabled:opacity-20 transition-colors"
                                        title="Monter"
                                    >
                                        <ArrowUpIcon className="w-5 h-5" />
                                    </button>
                                    <button 
                                        onClick={() => moveSlide(index, 1)}
                                        disabled={index === slides.length - 1}
                                        className="p-2 text-slate-400 hover:text-brand-600 disabled:opacity-20 transition-colors"
                                        title="Descendre"
                                    >
                                        <ArrowDownIcon className="w-5 h-5" />
                                    </button>
                                </div>
                                <div className="h-8 w-[1px] bg-slate-100 dark:bg-slate-700 mx-2 md:hidden"></div>
                                <div className="flex items-center gap-1">
                                    <button 
                                        onClick={() => toggleActif(slide)}
                                        className={`p-2 transition-colors ${slide.actif ? 'text-green-500 hover:text-green-600' : 'text-slate-400 hover:text-brand-500'}`}
                                        title={slide.actif ? "Désactiver" : "Activer"}
                                    >
                                        {slide.actif ? <EyeIcon className="w-5 h-5" /> : <EyeSlashIcon className="w-5 h-5" />}
                                    </button>
                                    <button 
                                        onClick={() => handleOpenEditModal(slide)}
                                        className="p-2 text-slate-400 hover:text-blue-600 transition-colors"
                                        title="Modifier"
                                    >
                                        <PencilSquareIcon className="w-5 h-5" />
                                    </button>
                                    <button 
                                        onClick={() => handleDelete(slide._id)}
                                        className="p-2 text-slate-400 hover:text-rose-600 transition-colors"
                                        title="Supprimer"
                                    >
                                        <TrashIcon className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Add/Edit Modal */}
            <Modal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                title={editingSlide ? "Modifier le Slide" : "Nouveau Slide Marketplace"}
                size="xl"
            >
                <form onSubmit={handleSubmit} className="space-y-8">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* Configuration Fields */}
                        <div className="space-y-6">
                            <div>
                                <label className="block text-sm font-black text-slate-700 dark:text-slate-300 uppercase mb-2">Titre Principal</label>
                                <input 
                                    type="text"
                                    required
                                    value={formData.titre}
                                    onChange={(e) => setFormData({...formData, titre: e.target.value})}
                                    placeholder="ex: La Grande Braderie"
                                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 rounded-2xl focus:border-brand-500 focus:ring-0 font-bold text-slate-900 dark:text-white transition-all"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-black text-slate-700 dark:text-slate-300 uppercase mb-2">Sous-titre / Description</label>
                                <input 
                                    type="text"
                                    value={formData.sousTitre}
                                    onChange={(e) => setFormData({...formData, sousTitre: e.target.value})}
                                    placeholder="ex: Jusqu'à -50% sur toute la collection"
                                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 rounded-2xl focus:border-brand-500 focus:ring-0 font-bold text-slate-900 dark:text-white transition-all"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-black text-slate-700 dark:text-slate-300 uppercase mb-2">Badge (Optionnel)</label>
                                    <input 
                                        type="text"
                                        value={formData.badge}
                                        onChange={(e) => setFormData({...formData, badge: e.target.value})}
                                        placeholder="ex: NEW"
                                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 rounded-2xl focus:border-brand-500 focus:ring-0 font-bold text-slate-900 dark:text-white transition-all uppercase"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-black text-slate-700 dark:text-slate-300 uppercase mb-2">Texte Bouton</label>
                                    <input 
                                        type="text"
                                        value={formData.texteBouton}
                                        onChange={(e) => setFormData({...formData, texteBouton: e.target.value})}
                                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 rounded-2xl focus:border-brand-500 focus:ring-0 font-bold text-slate-900 dark:text-white transition-all"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-black text-slate-700 dark:text-slate-300 uppercase mb-2">Lien du bouton (URL)</label>
                                <input 
                                    type="text"
                                    value={formData.lienBouton}
                                    onChange={(e) => setFormData({...formData, lienBouton: e.target.value})}
                                    placeholder="ex: /search?category=vins"
                                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 rounded-2xl focus:border-brand-500 focus:ring-0 font-bold text-slate-900 dark:text-white transition-all"
                                />
                            </div>

                            {/* Framing Adjustment Slider */}
                            <div className="p-4 bg-brand-50/50 dark:bg-brand-900/10 rounded-2xl border border-brand-100 dark:border-brand-900/20">
                                <div className="flex justify-between items-center mb-4">
                                    <label className="text-xs font-black text-brand-700 dark:text-brand-400 uppercase">Ajuster le cadrage vertical</label>
                                    <span className="text-xs font-bold text-brand-600 bg-white dark:bg-slate-800 px-2 py-1 rounded-lg border border-brand-100 dark:border-brand-900/30">{formData.imagePosition}%</span>
                                </div>
                                <input 
                                    type="range"
                                    min="0"
                                    max="100"
                                    value={formData.imagePosition}
                                    onChange={(e) => setFormData({...formData, imagePosition: parseInt(e.target.value)})}
                                    className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-600"
                                />
                                <div className="flex justify-between mt-2 px-1">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase">Haut</span>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase">Centre</span>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase">Bas</span>
                                </div>
                            </div>
                        </div>

                        {/* Image & Preview */}
                        <div className="space-y-6">
                            <div>
                                <label className="block text-sm font-black text-slate-700 dark:text-slate-300 uppercase mb-2">Image de fond</label>
                                <div className="relative group cursor-pointer">
                                    <input 
                                        type="file"
                                        accept="image/*"
                                        onChange={handleFileChange}
                                        className="absolute inset-0 opacity-0 cursor-pointer z-10"
                                    />
                                    <div className={`w-full aspect-video rounded-3xl border-4 border-dashed transition-all flex flex-col items-center justify-center p-4 overflow-hidden ${previewImage ? 'border-brand-500 bg-slate-900' : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 group-hover:border-brand-300'}`}>
                                        {previewImage ? (
                                            <>
                                                <img src={previewImage} alt="Preview" className="w-full h-full object-cover rounded-xl" />
                                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                    <PhotoIcon className="w-12 h-12 text-white" />
                                                    <span className="text-white font-bold ml-2">Changer l'image</span>
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                <PhotoIcon className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-2" />
                                                <span className="text-slate-500 dark:text-slate-400 font-bold">Cliquez pour uploader</span>
                                                <span className="text-[10px] text-slate-400 uppercase mt-1">PNG, JPG, WebP (Max 10Mo) — Recommandé: 1920×600px</span>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Real-time Visual Preview */}
                            <div>
                                <label className="block text-sm font-black text-slate-400 uppercase mb-2">Aperçu du rendu final</label>
                                <div className="relative w-full aspect-video rounded-3xl overflow-hidden bg-slate-900 shadow-2xl">
                                    {previewImage ? (
                                        <img 
                                            src={previewImage} 
                                            alt="Preview" 
                                            className="w-full h-full object-cover opacity-60 blur-[1px] transition-all duration-300" 
                                            style={{ objectPosition: `center ${formData.imagePosition}%` }}
                                        />
                                    ) : (
                                        <div className="w-full h-full bg-slate-800 flex items-center justify-center">
                                            <span className="text-slate-600 font-bold">En attente d'image...</span>
                                        </div>
                                    )}
                                    
                                    <div className="absolute inset-0 p-8 flex flex-col justify-center items-center text-center">
                                        {formData.badge && (
                                            <span className="px-3 py-1 bg-brand-600 text-white text-[10px] font-black uppercase rounded-lg mb-2 animate-bounce">
                                                {formData.badge}
                                            </span>
                                        )}
                                        <h1 className="text-2xl md:text-3xl font-black text-white leading-tight mb-2 drop-shadow-md">
                                            {formData.titre || "Votre Titre Ici"}
                                        </h1>
                                        <p className="text-slate-200 font-bold text-sm mb-6 max-w-[80%] drop-shadow-sm">
                                            {formData.sousTitre || "Votre description dynamique apparaîtra ici."}
                                        </p>
                                        <div className="px-5 py-2.5 bg-white text-slate-900 rounded-xl font-black text-xs shadow-xl hover:scale-105 transition-transform">
                                            {formData.texteBouton}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Footer Buttons */}
                    <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
                        <button 
                            type="button"
                            onClick={() => setShowModal(false)}
                            className="px-6 py-3 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl font-black transition-all"
                        >
                            Annuler
                        </button>
                        <button 
                            type="submit"
                            className="px-8 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl font-black shadow-xl shadow-brand-100 dark:shadow-none transition-all active:scale-95"
                        >
                            {editingSlide ? "Enregistrer les modifications" : "Créer le slide"}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default SliderManagement;
