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
    ChevronUpIcon,
    MapIcon,
    PhoneIcon
} from "@heroicons/react/24/outline";
import { getImageUrl } from "../../utils/imageUtils";
import { getClientInfo } from "../../utils/clientInfoUtils";


export default function PlanningTab({ 
    voyages, 
    livraisons,
    onOpenDetails, 
    onDemarrer,
    onNavigate,
    onCall,
    highlightVoyageId = null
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

        const voyagesEnRetard = [];
        const voyagesAujourdhui = [];
        const voyagesDemain = [];
        const voyagesSemaineProchaine = [];
        const voyagesPlus = [];

        voyagesPrevus.forEach(voyage => {
            const dateVoyage = new Date(voyage.date_depart);
            const dateVoyageOnly = new Date(dateVoyage.getFullYear(), dateVoyage.getMonth(), dateVoyage.getDate());

            if (dateVoyageOnly.getTime() < aujourdhui.getTime()) {
                voyagesEnRetard.push(voyage);
            } else if (dateVoyageOnly.getTime() === aujourdhui.getTime()) {
                voyagesAujourdhui.push(voyage);
            } else if (dateVoyageOnly.getTime() === demain.getTime()) {
                voyagesDemain.push(voyage);
            } else if (dateVoyageOnly >= aprèsDemain && dateVoyageOnly < finSemaine) {
                voyagesSemaineProchaine.push(voyage);
            } else if (dateVoyageOnly >= finSemaine) {
                voyagesPlus.push(voyage);
            }
        });

        return {
            enRetard: voyagesEnRetard,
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
            const clientInfo = getClientInfo(livraison.commande);
            const pointDeVenteId = clientInfo.id || 'unknown';
            
            if (!grouped[pointDeVenteId]) {
                grouped[pointDeVenteId] = {
                    pointDeVente: clientInfo.type === 'pdv' ? livraison.commande.pointDeVente : { _id: pointDeVenteId, ...clientInfo },
                    nom: clientInfo.nom,
                    livraisons: [],
                    adresse: clientInfo.adresse,
                    telephone: clientInfo.telephone,
                    clientInfo: clientInfo
                };
            }
            
            grouped[pointDeVenteId].livraisons.push(livraison);
        });
        
        return Object.values(grouped);
    };

    // Composant pour afficher une carte de voyage détaillée
    const VoyageCard = ({ voyage, showPeriod = false }) => {
        // États pour l'expansion des sections
        const [showAllClients, setShowAllClients] = useState(false);
        const [showAllProducts, setShowAllProducts] = useState(false);
        const PRODUCTS_LIMIT = 4; // Nombre de produits à afficher initialement

        const voyageLivraisons = livraisons.filter(l => {
            const voyageId = l.voyage?._id || l.voyage;
            return voyageId && voyageId.toString() === voyage._id.toString();
        });

        // Grouper les livraisons par point de vente
        const clientsUniques = groupLivraisonsByPointDeVente(voyageLivraisons);

        const dateDepart = new Date(voyage.date_depart);
        const heureDepart = dateDepart.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        
        // Utiliser date_arrivee_prevue si disponible, sinon +4h par défaut
        let heureFin = "--:--";
        if (voyage.date_arrivee_prevue) {
            const dateFin = new Date(voyage.date_arrivee_prevue);
            heureFin = dateFin.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        } else {
            const dateFinFallback = new Date(dateDepart.getTime() + (4 * 60 * 60 * 1000));
            heureFin = dateFinFallback.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        }

        const dateFormatee = dateDepart.toLocaleDateString('fr-FR', { 
            weekday: 'long', 
            day: 'numeric', 
            month: 'long' 
        });

        // Utiliser le nombre de clients uniques au lieu du nombre de livraisons
        const totalPoints = clientsUniques.length;

        // Déterminer combien de clients afficher
        const clientsToShow = showAllClients ? clientsUniques : clientsUniques.slice(0, 2);
        const productsToShow = showAllProducts ? clientsUniques : clientsUniques.slice(0, 2);

        const isHighlighted = highlightVoyageId && voyage._id === highlightVoyageId;

        return (
            <div className={`bg-white dark:bg-slate-900 rounded-2xl shadow-sm border transition-all duration-300 overflow-hidden text-slate-700 dark:text-white relative flex flex-col h-full ${
                isHighlighted 
                ? 'ring-4 ring-blue-500 ring-opacity-50 border-blue-500 dark:border-blue-500 shadow-xl scale-[1.02] z-20 animate-pulse-slow' 
                : 'border-slate-200 dark:border-slate-700 hover:shadow-md hover:border-blue-200' 
            }`}>
                {/* Badge "NOUVEAU" si mis en évidence */}
                {isHighlighted && (
                    <div className="absolute top-4 right-4 z-30">
                        <span className="bg-blue-600 text-white text-[10px] font-black px-2 py-1 rounded-full shadow-lg flex items-center gap-1 animate-bounce">
                            <div className="w-1.5 h-1.5 bg-white rounded-full animate-ping"></div>
                            SÉLECTIONNÉ
                        </span>
                    </div>
                )}
                {/* Ligne décorative haute */}
                <div className={`h-1.5 w-full bg-gradient-to-r ${isHighlighted ? 'from-blue-700 to-blue-500' : 'from-blue-600 to-blue-400'}`}></div>
                
                <div className="p-4 sm:p-5 flex-1 flex flex-col gap-4 sm:gap-5">
                    {/* EN TÊTE - VOYAGE */}
                    <div className="flex justify-between items-start">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="bg-blue-50 dark:bg-blue-800 text-blue-700 dark:text-blue-200 text-xs font-black px-2.5 py-1 rounded-md tracking-wider uppercase border border-blue-100 dark:border-blue-700 flex items-center gap-1.5">
                                    <TruckIcon className="w-3.5 h-3.5" />
                                    {formatIdBadge(voyage, 'voyage')}
                                </span>
                            </div>
                            <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-2">
                                {heureDepart} &rarr; {heureFin} <span className="text-sm font-medium text-slate-500 font-normal ml-1">(est.)</span>
                            </h3>
                            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5 flex items-center font-medium">
                                <CalendarDaysIcon className="w-4 h-4 mr-1.5 text-slate-400 dark:text-slate-500" />
                                {showPeriod ? dateFormatee : "Aujourd'hui"}
                            </p>
                        </div>
                        <div className="bg-amber-50 dark:bg-amber-800 text-amber-700 dark:text-amber-200 border border-amber-200 dark:border-amber-700 text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-sm">
                            <ClockIcon className="w-3.5 h-3.5" />
                            En attente
                        </div>
                    </div>

                    <div className="h-px w-full bg-slate-100 dark:bg-slate-700"></div>

                    {/* VOYAGE */}
                    <div>
                        <div className="flex items-center gap-2 mb-3 text-slate-800 dark:text-slate-200 font-bold uppercase tracking-wider text-xs">
                            <MapPinIcon className="w-4 h-4 text-blue-500" />
                            Voyage ({totalPoints} clients)
                        </div>
                        
                        <div className="relative pl-3 border-l-2 border-slate-200 dark:border-slate-700 space-y-3 ml-2">
                            {/* Progression UI - Affichage des clients uniques */}
                            {clientsToShow.map((clientGroup, idx) => (
                                <div key={`client-${clientGroup.pointDeVente?._id || idx}`} className="flex items-start gap-4 -ml-[19px] relative">
                                    <div className="mt-1 w-3.5 h-3.5 rounded-full bg-white dark:bg-slate-900 border-[3px] border-blue-500 flex-shrink-0 z-10"></div>
                                    <div className="flex-1 min-w-0 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 p-2.5 rounded-lg">
                                        <div className="text-slate-900 dark:text-white font-bold text-sm truncate">
                                            {clientGroup.nom}
                                            {clientGroup.livraisons.length > 1 && (
                                                <span className="ml-2 text-xs bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-200 px-2 py-1 rounded-full border border-blue-200 dark:border-blue-800">
                                                    {clientGroup.livraisons.length} livraisons
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{clientGroup.adresse}</div>
                                        <div className="flex items-center gap-2 mt-2">
                                            {clientGroup.adresse && onNavigate && (
                                                <button
                                                    onClick={() => onNavigate(clientGroup.clientInfo)}
                                                    className="flex-1 flex items-center justify-center space-x-1 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-[10px] font-bold"
                                                >
                                                    <MapIcon className="w-3.5 h-3.5" />
                                                    <span>GPS</span>
                                                </button>
                                            )}
                                            {clientGroup.telephone && onCall && (
                                                <button
                                                    onClick={() => onCall(clientGroup.telephone)}
                                                    className="flex-1 flex items-center justify-center space-x-1 px-3 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors text-[10px] font-bold"
                                                >
                                                    <PhoneIcon className="w-3.5 h-3.5" />
                                                    <span>APPEL</span>
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                            
                            {/* Bouton pour voir plus/moins de clients */}
                            {totalPoints > 2 && (
                                <div className="flex items-center gap-2 text-slate-500 font-semibold text-xs pt-1 border-slate-200">
                                    <button 
                                        onClick={() => setShowAllClients(!showAllClients)}
                                        className="bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-700 text-slate-600 dark:text-white hover:text-blue-700 dark:hover:text-blue-200 px-3 py-1.5 rounded-md text-xs font-bold w-full text-center border border-slate-200 dark:border-slate-600 transition-colors cursor-pointer flex items-center justify-center gap-1"
                                    >
                                        {showAllClients ? (
                                            <>
                                                <ChevronUpIcon className="w-3 h-3" />
                                                Voir moins
                                            </>
                                        ) : (
                                            <>
                                                <ChevronDownIcon className="w-3 h-3" />
                                                +{totalPoints - 2} autre{totalPoints - 2 > 1 ? 's' : ''} point{totalPoints - 2 > 1 ? 's' : ''} de vente
                                            </>
                                        )}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* LIVRAISONS ET PRODUITS - VERSION PROFESSIONNELLE */}
                    <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm flex-1">
                        <div className="bg-gradient-to-r from-blue-400 to-blue-500 px-3 py-2.5 sm:px-4 sm:py-3 text-white">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <ClipboardDocumentListIcon className="w-5 h-5" />
                                    <span className="font-bold text-sm uppercase tracking-wider">Détail du Chargement</span>
                                </div>
                                <div className="bg-white/20 backdrop-blur-sm px-2 py-1 rounded-full">
                                    <span className="text-xs font-bold">{productsToShow.length} client{productsToShow.length > 1 ? 's' : ''}</span>
                                </div>
                            </div>
                        </div>
                        
                        <div className="p-3 sm:p-4">
                            {productsToShow.length > 0 ? (
                                <div className="space-y-4">
                                    {productsToShow.map((clientGroup, idx) => {
                                        // Extraire les produits de toutes les livraisons de ce client
                                        const produitsClient = [];
                                        
                                        clientGroup.livraisons.forEach(livraison => {
                                            if (livraison.lignesLivraison && livraison.lignesLivraison.length > 0) {
                                                livraison.lignesLivraison.forEach(ligne => {
                                                    if (ligne.produit) {
                                                        produitsClient.push({ 
                                                            nom: ligne.produit.nom, 
                                                            quantite: ligne.quantite, 
                                                            quantite_lots: ligne.quantite_lots,
                                                            lot: ligne.lot,
                                                            image: ligne.produit.image
                                                        });
                                                    }
                                                });
                                            } else if (livraison.commande && livraison.commande.lignesCommande) {
                                                livraison.commande.lignesCommande.forEach(ligne => {
                                                    if (ligne.produit) {
                                                        produitsClient.push({ 
                                                            nom: ligne.produit.nom, 
                                                            quantite: ligne.quantite, 
                                                            quantite_lots: ligne.quantite_lots,
                                                            lot: ligne.lot,
                                                            image: ligne.produit.image
                                                        });
                                                    }
                                                });
                                            }
                                        });

                                        // Calculer le total des quantités pour ce client (en unités simples)
                                        const totalQuantiteClient = produitsClient.reduce((sum, produit) => {
                                            let quantiteEnUnites = 0;
                                            
                                            if (produit.lot && produit.quantite_lots) {
                                                // Si c'est un lot, multiplier quantité_lots par quantite_unitaire
                                                const quantiteUnitaire = produit.lot.quantite_unitaire || 1;
                                                quantiteEnUnites = produit.quantite_lots * quantiteUnitaire;
                                            } else {
                                                // Sinon, utiliser la quantité directement (unités simples)
                                                quantiteEnUnites = produit.quantite || 0;
                                            }
                                            
                                            return sum + quantiteEnUnites;
                                        }, 0);

                                        return (
                                            <div key={`client-products-${clientGroup.pointDeVente?._id || idx}`} 
                                                 className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200">
                                                
                                                {/* En-tête Client */}
                                                <div className="bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-700 dark:to-slate-800 px-3 py-2.5 sm:px-4 sm:py-3 border-b border-slate-200 dark:border-slate-700">
                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                        <div className="flex items-center gap-2 sm:gap-3">
                                                            <div className="w-8 h-8 shrink-0 bg-blue-100 dark:bg-blue-900/40 rounded-full flex items-center justify-center border border-blue-200 dark:border-blue-700">
                                                                <BuildingStorefrontIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                                            </div>
                                                            <div>
                                                                <h4 className="font-bold text-slate-800 dark:text-white text-sm">{clientGroup.nom}</h4>
                                                                <p className="text-xs text-slate-500 dark:text-slate-400">{clientGroup.adresse}</p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            {clientGroup.livraisons.length > 1 && (
                                                                <span className="bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 px-2 py-1 rounded-full text-xs font-bold border border-blue-200 dark:border-blue-800">
                                                                    {clientGroup.livraisons.length} livraisons
                                                                </span>
                                                            )}
                                                            <div className="bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300 px-3 py-1 rounded-full text-xs font-bold border border-orange-200 dark:border-orange-800">
                                                                {totalQuantiteClient} unités
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                                
                                                {/* Liste des Produits */}
                                                <div className="p-3 sm:p-4">
                                                    {produitsClient.length > 0 ? (
                                                        <div className="grid gap-2">
                                                            {(showAllProducts ? produitsClient : produitsClient.slice(0, PRODUCTS_LIMIT)).map((produit, prodIdx) => {
                                                                const quantiteAffichee = produit.lot && produit.quantite_lots ? produit.quantite_lots : produit.quantite;
                                                                const uniteAffichee = produit.lot?.nom ? 
                                                                    `${produit.lot.nom}${produit.lot.quantite_unitaire ? ` (${produit.lot.quantite_unitaire})` : ''}` : 
                                                                    'u.';
                                                                
                                                                return (
                                                                    <div key={prodIdx} className="flex items-center justify-between p-2 sm:p-3 bg-slate-50 dark:bg-slate-900/40 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors">
                                                                        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                                                                            <div className="w-10 h-10 rounded-lg overflow-hidden shadow-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                                                                                {produit.image ? (
                                                                                    <img 
                                                                                        src={getImageUrl(produit.image)}
                                                                                        alt={produit.nom}
                                                                                        className="w-full h-full object-cover"
                                                                                    />
                                                                                ) : (
                                                                                    <div className="w-full h-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center">
                                                                                        <CubeIcon className="w-5 h-5 text-white" />
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                            <div className="flex-1">
                                                                                <h5 className="font-semibold text-slate-800 dark:text-white text-sm">
                                                                                    {quantiteAffichee} {produit.nom}
                                                                                    {produit.lot?.quantite_unitaire && (
                                                                                        <span className="text-slate-600 dark:text-slate-400">(X{produit.lot.quantite_unitaire})</span>
                                                                                    )}
                                                                                </h5>
                                                                            </div>
                                                                        </div>

                                                                    </div>
                                                                );
                                                            })}
                                                            
                                                            {/* Bouton Voir plus/moins pour les produits */}
                                                            {produitsClient.length > PRODUCTS_LIMIT && (
                                                                <button
                                                                    onClick={() => setShowAllProducts(!showAllProducts)}
                                                                    className="w-full mt-3 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 border border-slate-200 dark:border-slate-600 rounded-lg text-slate-600 dark:text-white hover:text-slate-800 font-medium text-xs transition-all duration-200 flex items-center justify-center gap-2"
                                                                >
                                                                    {showAllProducts ? (
                                                                        <>
                                                                            <ChevronUpIcon className="w-3 h-3" />
                                                                            Voir moins
                                                                        </>
                                                                    ) : (
                                                                        <>
                                                                            <ChevronDownIcon className="w-3 h-3" />
                                                                            +{produitsClient.length - PRODUCTS_LIMIT} produit{produitsClient.length - PRODUCTS_LIMIT > 1 ? 's' : ''}
                                                                        </>
                                                                    )}
                                                                </button>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <div className="text-center py-6">
                                                            <CubeIcon className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                                                            <p className="text-slate-400 text-sm">Aucun produit à charger</p>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="text-center py-8">
                                    <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-3">
                                        <CubeIcon className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                                    </div>
                                    <h3 className="font-semibold text-slate-600 dark:text-slate-300 mb-1">Aucune livraison assignée</h3>
                                    <p className="text-slate-400 dark:text-slate-500 text-sm">Les détails de chargement apparaîtront ici</p>
                                </div>
                            )}
                            
                            {/* Bouton pour voir plus/moins de produits */}
                            {clientsUniques.length > 2 && (
                                <div className="text-center pt-2">
                                    <button
                                        onClick={() => setShowAllProducts(!showAllProducts)}
                                        className="text-blue-600 hover:text-blue-700 font-bold text-xs transition-colors flex items-center justify-center gap-1 mx-auto"
                                    >
                                        {showAllProducts ? (
                                            <>
                                                <ChevronUpIcon className="w-3 h-3" />
                                                Voir moins
                                            </>
                                        ) : (
                                            <>
                                                <ChevronDownIcon className="w-3 h-3" />
                                                Voir {clientsUniques.length - 2 === 1 ? "l'autre client" : "les " + (clientsUniques.length - 2) + " autres clients"}...
                                            </>
                                        )}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 p-4 sm:p-5 pt-0 mt-auto bg-white dark:bg-slate-900">
                    <button
                        onClick={() => onOpenDetails(voyage)}
                        className="flex-1 py-3 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-white rounded-xl font-bold text-sm transition-colors active:scale-95 border-2 border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-center gap-2"
                    >
                        <EyeIcon className="w-5 h-5 text-slate-400 dark:text-slate-500" />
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

    // Composant pour une section de période
    const SectionPeriode = ({ titre, voyages, couleur, icone, showPeriod = false, dateInfo = null }) => {
        if (voyages.length === 0) return null;

        return (
            <div className="space-y-4">
                <div className={`flex items-center justify-between p-4 rounded-xl border bg-white dark:bg-slate-900 ${couleur}`}>
                    <div className="flex items-center gap-3">
                        {icone}
                        <div>
                            <h3 className="font-bold text-lg text-slate-900 dark:text-white">{titre}</h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                                {voyages.length} voyage{voyages.length > 1 ? 's' : ''} prévu{voyages.length > 1 ? 's' : ''}
                            </p>
                        </div>
                    </div>
                    {dateInfo && (
                        <div className="text-right">
                            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{dateInfo}</p>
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
        <div className="space-y-8 animate-fade-in pb-20 dark:text-white">
            {/* En-tête */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
                <h2 className="text-xl sm:text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
                    <CalendarDaysIcon className="w-8 h-8 text-blue-600" />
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
                <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-soft border border-slate-100 dark:border-slate-800 p-12 flex flex-col items-center justify-center text-center transition-colors">
                    <div className="w-24 h-24 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6 transition-colors">
                        <ClipboardDocumentListIcon className="w-12 h-12 text-slate-400 dark:text-slate-500" />
                    </div>
                    <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-3">Aucun voyage prévu</h3>
                    <p className="text-slate-500 dark:text-slate-400 max-w-md text-lg">
                        Vous n'avez pas de voyages en attente dans votre planning pour le moment.
                    </p>
                </div>
            ) : (
                <div className="space-y-8">
                    {/* En retard / Passé */}
                    <SectionPeriode
                        titre="En retard / À traiter"
                        voyages={voyagesParPeriode.enRetard}
                        couleur="border-red-200 border-l-4 border-l-red-600 bg-red-50/50 dark:bg-red-900/20 shadow-sm"
                        icone={<div className="w-10 h-10 bg-red-100 dark:bg-red-900/40 rounded-full flex items-center justify-center text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800"><ClockIcon className="w-6 h-6" /></div>}
                        showPeriod={true}
                        dateInfo="Dates passées"
                    />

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