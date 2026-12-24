/**
 * Lecture des métadonnées d'un bien (`metadataURI`).
 *
 * Schémas pris en charge : ipfs://, https://, chemin local (/metadata/x.json) et data:application/json.
 * Toute indisponibilité (réseau, délai de 5 s, JSON invalide, schéma inconnu) renvoie `null` :
 * l'interface retombe alors sur ses valeurs par défaut, sans jamais lever d'exception.
 *
 * Champs reconnus dans le JSON : imageUrl | image, gallery[], description, propertyType,
 * expectedYieldPercent, createdAt.
 */

import env from '../config/env.js';

const TIMEOUT_MS = 5000;
const cache = new Map();

/** ipfs://CID/chemin → URL de la passerelle configurée ; les autres URI sont renvoyées telles quelles. */
export function resolveIpfsUri(uri) {
  const value = String(uri ?? '').trim();
  if (value.startsWith('ipfs://')) {
    return `${env.ipfsGatewayUrl}${value.slice(7).replace(/^ipfs\//, '')}`;
  }
  return value;
}

function decodeDataUri(uri) {
  const comma = uri.indexOf(',');
  const head = uri.slice(0, comma);
  const body = uri.slice(comma + 1);
  if (head.includes(';base64')) {
    const binary = atob(body);
    return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
  }
  return decodeURIComponent(body);
}

/** Objet → URI `data:application/json;base64,…` (stockable dans metadataURI, UTF-8 sûr). */
export function encodeMetadataUri(object) {
  const bytes = new TextEncoder().encode(JSON.stringify(object));
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return `data:application/json;base64,${btoa(binary)}`;
}

/**
 * @param {string} uri metadataURI du bien
 * @returns {Promise<object|null>} le JSON, ou null si indisponible
 */
export function readMetadata(uri) {
  const key = String(uri ?? '').trim();
  if (!key) return Promise.resolve(null);
  if (!cache.has(key)) {
    cache.set(
      key,
      (async () => {
        try {
          if (key.startsWith('data:application/json')) return JSON.parse(decodeDataUri(key));
          if (!/^(ipfs|https?):\/\//.test(key) && !key.startsWith('/')) return null;
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
          try {
            const response = await fetch(resolveIpfsUri(key), { signal: controller.signal });
            if (!response.ok) return null;
            const json = await response.json();
            return json && typeof json === 'object' ? json : null;
          } finally {
            clearTimeout(timer);
          }
        } catch {
          return null;
        }
      })().then((value) => {
        if (value === null) cache.delete(key); // une indisponibilité n'est pas mémorisée
        return value;
      }),
    );
  }
  return cache.get(key);
}
