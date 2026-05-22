import { getShortPlusCode } from './plusCodeUtils';

/**
 * Unifie les informations d'un client (PDV ou Particulier) à partir d'une commande.
 * 
 * @param {Object} commande - L'objet commande contenant pointDeVente, client et adresse_livraison
 * @returns {Object} Un objet contenant nom, adresse, telephone, email, type et label
 */
export function getClientInfo(commande) {
  if (!commande) return { nom: 'Inconnu', adresse: '', telephone: '', email: '', type: 'inconnu', label: 'Destinataire' };
  
  // Cas 1: Point de Vente (B2B)
  if (commande.pointDeVente) {
    const pdv = commande.pointDeVente;
    const addr = commande.adresse_livraison;
    
    let lat = (addr?.latitude !== undefined && addr?.latitude !== null) ? addr.latitude : pdv.latitude;
    let lng = (addr?.longitude !== undefined && addr?.longitude !== null) ? addr.longitude : pdv.longitude;
    
    // Fallback : extraire depuis localisation_gps si nécessaire (format "lat,lng")
    if ((!lat || !lng) && pdv.localisation_gps) {
      const coords = pdv.localisation_gps.split(',');
      if (coords.length === 2) {
        lat = Number(coords[0]);
        lng = Number(coords[1]);
      }
    }

    let adresseFormatee = addr?.rue || pdv.adresse || '';
    if (lat && lng) {
      if (!adresseFormatee || adresseFormatee === 'Point sur la carte' || adresseFormatee === 'Sélectionné sur la carte') {
        const plusCode = getShortPlusCode(Number(lat), Number(lng));
        adresseFormatee = `📍 ${plusCode} Tunisie`;
      } else if (!adresseFormatee.includes('+')) {
        const plusCode = getShortPlusCode(Number(lat), Number(lng));
        adresseFormatee = `${adresseFormatee} (📍 ${plusCode})`;
      }
    }

    return {
      nom: pdv.nom || 'PDV inconnu',
      adresse: adresseFormatee,
      telephone: pdv.telephone || '',
      email: pdv.email || '',
      type: 'pdv',
      label: 'Point de Vente',
      latitude: lat,
      longitude: lng
    };
  }
  
  // Cas 2: Client Particulier (Marketplace)
  if (commande.client) {
    const addr = commande.adresse_livraison;
    let adresseFormatee = '';
    if (addr) {
      if (addr.latitude && addr.longitude) {
        if (addr.rue && addr.rue.includes('+')) {
          adresseFormatee = `📍 ${addr.rue}`;
        } else {
          const plusCode = getShortPlusCode(Number(addr.latitude), Number(addr.longitude));
          const gov = addr.gouvernorat && addr.gouvernorat !== 'Sélectionné sur la carte' ? addr.gouvernorat : '';
          adresseFormatee = `📍 ${plusCode}${gov ? ' ' + gov : ''}`;
        }
      } else {
        const components = [addr.rue, addr.localite, addr.delegation, addr.gouvernorat]
          .map(c => c?.trim())
          .filter(Boolean);
        adresseFormatee = components.length > 0 ? components.join(', ') : '';
      }
    }
    
    // Priorité au nom du compte client, sinon nom dans l'adresse de livraison
    let nomComplet = `${commande.client.prenom || ''} ${commande.client.nom || ''}`.trim();
    if (!nomComplet && addr) {
      nomComplet = `${addr.prenom || ''} ${addr.nom || ''}`.trim();
    }

    return {
      nom: nomComplet || 'Client Inconnu',
      adresse: adresseFormatee,
      telephone: commande.client.telephone || addr?.telephone || '',
      email: commande.client.email || '',
      type: 'client',
      label: 'Client Particulier',
      latitude: addr?.latitude,
      longitude: addr?.longitude
    };
  }
  
  // Cas 3: Fallback adresse_livraison seule (cas limites)
  if (commande.adresse_livraison) {
    const addr = commande.adresse_livraison;
    let adresseFormatee = '';
    if (addr.latitude && addr.longitude) {
      if (addr.rue && addr.rue.includes('+')) {
        adresseFormatee = `📍 ${addr.rue}`;
      } else {
        const plusCode = getShortPlusCode(Number(addr.latitude), Number(addr.longitude));
        const gov = addr.gouvernorat && addr.gouvernorat !== 'Sélectionné sur la carte' ? addr.gouvernorat : '';
        adresseFormatee = `📍 ${plusCode}${gov ? ' ' + gov : ''}`;
      }
    } else {
      const components = [addr.rue, addr.localite, addr.delegation, addr.gouvernorat]
        .map(c => c?.trim())
        .filter(Boolean);
      adresseFormatee = components.length > 0 ? components.join(', ') : '';
    }
    
    const nomComplet = `${addr.prenom || ''} ${addr.nom || ''}`.trim();

    return {
      nom: nomComplet || 'Client Inconnu',
      adresse: adresseFormatee,
      telephone: addr.telephone || '',
      email: '',
      type: 'client',
      label: 'Client Particulier',
      latitude: addr.latitude,
      longitude: addr.longitude
    };
  }
  
  return { nom: 'Inconnu', adresse: '', telephone: '', email: '', type: 'inconnu', label: 'Destinataire', latitude: undefined, longitude: undefined };
}
