import { useState } from "react";
import { formatIdBadge } from "../../utils/idFormatter";
import { 
    ClipboardDocumentListIcon, 
    CalendarDaysIcon,
    TruckIcon,
    MapPinIcon,
    ClockIcon,
    UserIcon,
    BuildingStorefrontIcon,
    EyeIcon,
    CubeIcon,
    ChevronDownIcon,
    ChevronUpIcon
} from "@heroicons/react/24/outline";

export default function PlanningTab({ 
    voyages, 
    livraisons,
    onOpenDetails, 
    onDemarrer 
}) {
    // Ne garder que les voyages prévus/en attente
    const voyagesPrevus = voyages.filter(v => v.statut === 'EN_ATTENTE');

    // Fonction pour organiser les voyages par période
    const organiserVoyagesParPeriode = () => {
        const maintenant = new Date();
        const aujourdhui = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate());
        const demain = new Date(aujourdhui);
        demain.setDate(demain.getDate() + 1);
        const aprèsDemain = new Date(aujourdhui);
        aprèsDemain.setDate(aprèsDemain.getDate() + 2);
        const finSemaine = new Date(aujourdhui);
        finSemaine.setDate(finSemaine.getDate() + 7);

        const voyagesAujourdhui = [];
        const voyagesDemain = [];
        const voyagesSemaineProchaine = [];
        const voyagesPlus = [];

        voyagesPrevus.forEach(voyage => {
            const dateVoyage = new Date(voyage.date_depart);
            const dateVoyageOnly = new Date(dateVoyage.getFullYear(), dateVoyage.getMonth(), dateVoyage.getDate());

            if (dateVoyageOnly.getTime() === aujourdhui.getTime()) {
                voyagesAujourdhui.push(voyage);
            } else if (dateVoyageOnly.getTime() === demain.getTime()) {
                voyagesDemain.push(voyage);
            } else if (dateVoyageOnly >= aprèsDemain && dateVoyageOnly < finSemaine) {
                voyagesSemaineProchaine.push(voyage);
            } else {
                voyagesPlus.push(voyage);
            }
        });

        return {
            aujourdhui: voyagesAujourdhui,
            demain: voyagesDemain,
            semaineProchaine: voyagesSemaineProchaine,
            plus: voyagesPlus
        };
    };

    const voyagesParPeriode = organiserVoyagesParPeriode();

    // Fonction pour grouper les livraisons par point de vente
    const groupLivraisonsByPointDeVente = (livraisons) => {
        const grouped = {};
        livraisons.forEach(livraison => {
            const pointDeVenteId = livraison.commande?.pointDeVente?._id || 'unknown';
            const pointDeVenteName = livraison.commande?.pointDeVente?.nom || 'Client inconnu';
            
            if (!grouped[pointDeVenteId]) {
                grouped[pointDeVenteId] = {
                    pointDeVente: livraison.commande?.pointDeVente,
                    nom: pointDeVenteName,
                    livraisons: [],
                    adresse: livraison.commande?.pointDeVente?.adresse || livraison.adresse_livraison || 'Sans adresse'
                };
            }
            
            grouped[pointDeVenteId].livraisons.push(livraison);
        });
        
        return Object.values(grouped);
    };

    // Composant pour afficher une carte de voyage détaillée
    const VoyageCard = ({ voyage, showPeriod = false }) => {
        const voyageLivraisons = livraisons.filter(l => {
            const voyageId = l.voyage?._id || l.voyage;
            return voyageId && voyageId.toString() === voyage._id.toString();
        });

        // Grouper les livraisons par point de vente
        const clientsUniques = groupLivraisonsByPointDeVente(voyageLivraisons);

        const dateDepart = new Date(voyage.date_depart);
        const heureDepart = dateDepart.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        
        // Calcul pour l'heure de fin estimée (ex: +4 heures)
        const dateFin = new Date(dateDepart.getTime() + (4 * 60 * 60 * 1000));
        const heureFin = dateFin.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

        const dateFormatee = dateDepart.toLocaleDateString('fr-FR', { 
            weekday: 'long', 
            day: 'numeric', 
            month: 'long' 
        });

        // Utiliser le nombre de clients uniques au lieu du nombre de livraisons
        const totalPoints = clientsUniques.length;

        return (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 hover:shadow-md hover:border-blue-200 transition-all duration-300 overflow-hidden text-slate-700 relative flex flex-col h-full">
                {/* Ligne décorative haute */}
                <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 to-blue-400"></div>
                
                <div className="p-5 flex-1 flex flex-col gap-5">
                    {/* EN TÊTE - VOYAGE */}
                    <div className="flex justify-between items-start">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="bg-blue-50 text-blue-700 text-xs font-black px-2.5 py-1 rounded-md tracking-wider uppercase border border-blue-100 flex items-center gap-1.5">
                                    <TruckIcon className="w-3.5 h-3.5" />
                                    {formatIdBadge(voyage, 'voyage')}
                                </span>
                            </div>
                            <h3 className="text-xl font-black text-slate-900 mt-2">
                                {heureDepart} &rarr; {heureFin} <span className="text-sm font-medium text-slate-500 font-normal ml-1">(est.)</span>
                            </h3>
                            <p className="text-sm text-slate-600 mt-0.5 flex items-center font-medium">
                                <CalendarDaysIcon className="w-4 h-4 mr-1.5 text-slate-400" />
                                {showPeriod ? dateFormatee : "Aujourd'hui"}
                            </p>
                        </div>
                        <div className="bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-sm">
                            <ClockIcon className="w-3.5 h-3.5" />
                            En attente
                        </div>
                    </div>

                    <div className="h-px w-full bg-slate-100"></div>

                    {/* TOURNÉE */}
                    <div>
                        <div className="flex items-center gap-2 mb-3 text-slate-800 font-bold uppercase tracking-wider text-xs">
                            <MapPinIcon className="w-4 h-4 text-blue-500" />
                            Tournée ({totalPoints} clients)
                        </div>
                        
                        <div className="relative pl-3 border-l-2 border-slate-200 space-y-3 ml-2">
                            {/* Progression UI (simulation pour l'état EN ATTENTE) - Affichage des clients uniques */}
                            {clientsUniques.slice(0, 2).map((clientGroup, idx) => (
                                <div key={`client-${clientGroup.pointDeVente?._id || idx}`} className="flex items-start gap-4 -ml-[19px] relative">
                                    <div className="mt-1 w-3.5 h-3.5 rounded-full bg-white border-[3px] border-blue-500 flex-shrink-0 z-10"></div>
                                    <div className="flex-1 min-w-0 bg-slate-50 border border-slate-100 p-2.5 rounded-lg">
                                        <div className="text-slate-900 font-bold text-sm truncate">
                                            {clientGroup.nom}
                                            {clientGroup.livraisons.length > 1 && (
                                                <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                                                    {clientGroup.livraisons.length} livraisons
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-xs text-slate-500 truncate mt-0.5">{clientGroup.adresse}</div>
                                    </div>
                                </div>
                            ))}
                            {totalPoints > 2 && (
                                <div className="flex items-center gap-2 text-slate-500 font-semibold text-xs pt-1 border-slate-200">
                                    <span className="bg-slate-100 text-slate-600 px-3 py-1.5 rounded-md text-xs font-bold w-full text-center border border-slate-200">
                                        +{totalPoints - 2} autre{totalPoints - 2 > 1 ? 's' : ''} point{totalPoints - 2 > 1 ? 's' : ''} de vente
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* LIVRAISONS ET PRODUITS */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex-1">
                        <div className="flex items-center justify-between mb-3 border-b border-slate-200 pb-2">
                            <div className="flex items-center gap-2 text-slate-800 font-bold uppercase tracking-wider text-xs">
                                <CubeIcon className="w-4 h-4 text-orange-500" />
                                Détail du Chargement
                            </div>
                        </div>
                        
                        <div className="space-y-3">
                            {clientsUniques.length > 0 ? (
                                clientsUniques.slice(0, 2).map((clientGroup, idx) => {
                                    // Extraire les produits de toutes les livraisons de ce client
                                    const produitsClient = [];
                                    
                                    clientGroup.livraisons.forEach(livraison => {
                                        if (livraison.lignesLivraison && livraison.lignesLivraison.length > 0) {
                                            livraison.lignesLivraison.forEach(ligne => {
                                                if (ligne.produit) produitsClient.push({ nom: ligne.produit.nom, quantite: ligne.quantite, lot: ligne.lot });
                                            });
                                        } else if (livraison.commande && livraison.commande.lignesCommande) {
                                            livraison.commande.lignesCommande.forEach(ligne => {
                                                if (ligne.produit) produitsClient.push({ nom: ligne.produit.nom, quantite: ligne.quantite, lot: ligne.lot });
                                            });
                                        }
                                    });

                                    return (
                                        <div key={`client-products-${clientGroup.pointDeVente?._id || idx}`} className="relative">
                                            <div className="flex items-center gap-2 mb-1.5">
                                                <BuildingStorefrontIcon className="w-3.5 h-3.5 text-slate-400" />
                                                <span className="text-slate-700 font-bold text-xs truncate max-w-[200px]">
                                                    {clientGroup.nom}
                                                    {clientGroup.livraisons.length > 1 && (
                                                        <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                                                            {clientGroup.livraisons.length} livraisons
                                                        </span>
                                                    )}
                                                </span>
                                            </div>
                                            
                                            <div className="space-y-1.5 pl-5">
                                                {produitsClient.length > 0 ? (
                                                    produitsClient.map((produit, prodIdx) => (
                                                        <div key={prodIdx} className="flex items-center gap-2 text-xs">
                                                            <div className="flex items-center justify-center bg-orange-100 text-orange-700 font-black rounded w-6 h-5">
                                                                {produit.quantite}
                                                            </div>
                                                            <span className="text-slate-500 text-[10px] uppercase font-bold">{produit.lot?.nom || 'u.'}</span>
                                                            <span className="text-slate-700 font-medium truncate">{produit.nom}</span>
                                                        </div>
                                                    ))
                                                ) : (
                                                    <div className="text-slate-400 italic text-xs">Aucun produit</div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="text-slate-500 italic text-sm text-center py-2">Aucune livraison assignée</div>
                            )}
                            
                            {clientsUniques.length > 2 && (
                                <div className="text-blue-600 font-bold text-xs text-center pt-2">
                                    Voir {clientsUniques.length - 2 === 1 ? "l'autre client" : `les ${clientsUniques.length - 2} autres clients`}...
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 p-5 pt-0 mt-auto bg-white">
                    <button
                        onClick={() => onOpenDetails(voyage)}
                        className="flex-1 py-3 bg-white hover:bg-slate-50 text-slate-700 rounded-xl font-bold text-sm transition-colors active:scale-95 border-2 border-slate-200 shadow-sm flex items-center justify-center gap-2"
                    >
                        <EyeIcon className="w-5 h-5 text-slate-400" />
                        Détails
                    </button>
                    <button
                        onClick={() => onDemarrer(voyage._id)}
                        className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm transition-colors shadow-md shadow-blue-200 active:scale-95 flex items-center justify-center gap-2"
                    >
                        <TruckIcon className="w-5 h-5" />
                        Démarrer
                    </button>
                </div>
            </div>
        );
    };
    // États pour l'expansion des sections
    const [showAllClients, setShowAllClients] = useState(false);
    const [showAllProducts, setShowAllProducts] = useState(false);

    // Composant pour une section de période
    const SectionPeriode = ({ titre, voyages, couleur, icone, showPeriod = false, dateInfo = null }) => {
        if (voyages.length === 0) return null;

        return (
            <div className="space-y-4">
                <div className={`flex items-center justify-between p-4 rounded-xl border bg-white ${couleur}`}>
                    <div className="flex items-center gap-3">
                        {icone}
                        <div>
                            <h3 className="font-bold text-lg text-slate-900">{titre}</h3>
                            <p className="text-sm text-slate-500 font-medium">
                                {voyages.length} voyage{voyages.length > 1 ? 's' : ''} prévu{voyages.length > 1 ? 's' : ''}
                            </p>
                        </div>
                    </div>
                    {dateInfo && (
                        <div className="text-right">
                            <p className="text-sm font-bold text-slate-700">{dateInfo}</p>
                        </div>
                    )}
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                    {voyages.map(voyage => (
                        <VoyageCard 
                            key={voyage._id} 
                            voyage={voyage} 
                            showPeriod={showPeriod}
                        />
                    ))}
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-8 animate-fade-in pb-20">
            {/* En-tête */}
            <div className="flex items-center justify-between mb-2">
                <h2 className="text-2xl md:text-3xl font-display font-bold text-slate-900 tracking-tight flex items-center gap-3">
                    <span className="text-3xl">📅</span> 
                    Planning
                </h2>
                <div className="flex items-center gap-2">
                    <span className="px-4 py-2 bg-brand-50 text-brand-700 rounded-full text-sm font-bold border border-brand-100 flex items-center gap-2">
                        <CalendarDaysIcon className="w-4 h-4" />
                        {voyagesPrevus.length} voyage{voyagesPrevus.length > 1 ? 's' : ''} prévu{voyagesPrevus.length > 1 ? 's' : ''}
                    </span>
                </div>
            </div>

            {voyagesPrevus.length === 0 ? (
                <div className="bg-white rounded-3xl shadow-soft border border-slate-100 p-12 flex flex-col items-center justify-center text-center">
                    <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mb-6">
                        <ClipboardDocumentListIcon className="w-12 h-12 text-slate-400" />
                    </div>
                    <h3 className="text-2xl font-bold text-slate-800 mb-3">Aucun voyage prévu</h3>
                    <p className="text-slate-500 max-w-md text-lg">
                        Vous n'avez pas de voyages en attente dans votre planning pour le moment.
                    </p>
                </div>
            ) : (
                <div className="space-y-8">
                    {/* Aujourd'hui */}
                    <SectionPeriode
                        titre="Aujourd'hui"
                        voyages={voyagesParPeriode.aujourdhui}
                        couleur="border-blue-200 border-l-4 border-l-blue-600 shadow-sm"
                        icone={<div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center text-blue-600 border border-blue-100"><CalendarDaysIcon className="w-6 h-6" /></div>}
                        showPeriod={false}
                        dateInfo={new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
                    />

                    {/* Demain */}
                    <SectionPeriode
                        titre="Demain"
                        voyages={voyagesParPeriode.demain}
                        couleur="border-slate-200 shadow-sm"
                        icone={<div className="w-10 h-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-500 border border-slate-100"><CalendarDaysIcon className="w-6 h-6" /></div>}
                        showPeriod={false}
                        dateInfo={(() => {
                            const demain = new Date();
                            demain.setDate(demain.getDate() + 1);
                            return demain.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
                        })()}
                    />

                    {/* Cette semaine */}
                    <SectionPeriode
                        titre="Cette semaine"
                        voyages={voyagesParPeriode.semaineProchaine}
                        couleur="border-slate-200 shadow-sm opacity-90"
                        icone={<div className="w-10 h-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 border border-slate-100"><CalendarDaysIcon className="w-6 h-6" /></div>}
                        showPeriod={true}
                        dateInfo={(() => {
                            const debut = new Date();
                            debut.setDate(debut.getDate() + 2);
                            const fin = new Date();
                            fin.setDate(fin.getDate() + 7);
                            return `${debut.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} - ${fin.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`;
                        })()}
                    />

                    {/* Plus tard */}
                    <SectionPeriode
                        titre="Plus tard"
                        voyages={voyagesParPeriode.plus}
                        couleur="border-slate-200 shadow-sm opacity-80"
                        icone={<div className="w-10 h-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 border border-slate-100"><ClockIcon className="w-6 h-6" /></div>}
                        showPeriod={true}
                        dateInfo="Semaines suivantes"
                    />
                </div>
            )}
        </div>
    );
}