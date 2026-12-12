import axios from 'axios';

const API_BASE = 'http://localhost:8081/api';

export const getSongs = (q = '') =>
  axios.get(`${API_BASE}/songs`, { params: q ? { q } : {} }).then(res => res.data);

export const discoverSongs = (q) =>
  axios.get(`${API_BASE}/discover`, { params: { q } }).then(res => res.data);

export const createSong = (songData) =>
  axios.post(`${API_BASE}/songs`, songData).then(res => res.data);

export const getPlaylists = (userId = 1) =>
  axios.get(`${API_BASE}/users/${userId}/playlists`).then(res => res.data);

export const createPlaylist = (name) =>
  axios.post(`${API_BASE}/playlists`, { name }).then(res => res.data);

export const addSongToPlaylist = (playlistId, songId) =>
  axios.post(`${API_BASE}/playlists/${playlistId}/songs/${songId}`).then(res => res.data);

export const getFavorites = (userId = 1) =>
  axios.get(`${API_BASE}/users/${userId}/favorites`).then(res => res.data);

export const addFavorite = (userId, songId) =>
  axios.post(`${API_BASE}/favorites`, { user: { id: userId }, song: { id: songId } }).then(res => res.data);

export const translateLyrics = (lyrics, target_language) =>
  axios.post(`${API_BASE}/genai/translate`, { lyrics, target_language }).then(res => res.data);

export const explainLyrics = (lyrics, song_title, artist) =>
  axios.post(`${API_BASE}/genai/explain`, { lyrics, song_title, artist }).then(res => res.data);

export const analyzeMood = (lyrics, song_title, artist) =>
  axios.post(`${API_BASE}/genai/mood`, { lyrics, song_title, artist }).then(res => res.data);

export const transliterateLyrics = (lyrics) =>
  axios.post(`${API_BASE}/genai/transliterate`, { lyrics }).then(res => res.data);

export const coachSinging = (lyrics, song_title, artist) =>
  axios.post(`${API_BASE}/genai/vocal-coach`, { lyrics, song_title, artist }).then(res => res.data);
