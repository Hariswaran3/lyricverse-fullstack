import React, { useState, useEffect, useRef } from 'react';
import {
  Music, Sparkles, Languages, BookOpen, Heart, ListMusic,
  Search, PlusCircle, Globe, Play, Pause, Volume2, Download, Type, Mic
} from 'lucide-react';
import {
  getSongs,
  discoverSongs,
  createSong,
  getPlaylists,
  createPlaylist,
  addSongToPlaylist,
  getFavorites,
  addFavorite,
  translateLyrics,
  explainLyrics,
  analyzeMood,
  transliterateLyrics,
  coachSinging,
} from './api';

export default function App() {
  const [songs, setSongs] = useState([]);
  const [selectedSong, setSelectedSong] = useState(null);
  const [playlists, setPlaylists] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [search, setSearch] = useState('');

  // Online Discovery state
  const [onlineQuery, setOnlineQuery] = useState('');
  const [onlineResults, setOnlineResults] = useState([]);
  const [searchingOnline, setSearchingOnline] = useState(false);
  const [showDiscover, setShowDiscover] = useState(false);

  // Audio Player state
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  // GenAI states
  const [targetLang, setTargetLang] = useState('English');
  const [aiTab, setAiTab] = useState('translate');
  const [aiOutput, setAiOutput] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceRate, setVoiceRate] = useState(0.85);

  // Add Song & Playlist states
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newLang, setNewLang] = useState('');
  const [newLyrics, setNewLyrics] = useState('');
  const [newPlaylistName, setNewPlaylistName] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
      setProgress(0);
      if (selectedSong?.audioUrl) {
        audioRef.current.src = selectedSong.audioUrl;
        audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      }
    }
  }, [selectedSong]);

  const loadData = async () => {
    try {
      const [songsData, playlistsData, favData] = await Promise.all([
        getSongs(),
        getPlaylists(1),
        getFavorites(1),
      ]);
      setSongs(songsData);
      if (songsData.length > 0 && !selectedSong) {
        setSelectedSong(songsData[0]);
      }
      setPlaylists(playlistsData);
      setFavorites(favData);
    } catch (err) {
      console.error('Error connecting to Spring Boot API:', err);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    const results = await getSongs(search);
    setSongs(results);
  };

  const handleOnlineDiscover = async (e) => {
    e.preventDefault();
    if (!onlineQuery.trim()) return;
    setSearchingOnline(true);
    try {
      const results = await discoverSongs(onlineQuery);
      setOnlineResults(results);
    } catch (err) {
      console.error('Online search failed:', err);
    } finally {
      setSearchingOnline(false);
    }
  };

  const handleImportOnlineSong = async (track) => {
    const saved = await createSong({
      title: track.title,
      artistName: track.artistName,
      language: track.language,
      lyrics: track.lyrics,
      audioUrl: track.audioUrl,
      coverUrl: track.coverUrl,
    });
    setSongs([saved, ...songs]);
    setSelectedSong(saved);
    setShowDiscover(false);
  };

  const handleAddSong = async (e) => {
    e.preventDefault();
    if (!newTitle || !newLyrics) return;
    const created = await createSong({
      title: newTitle,
      language: newLang || 'Unknown',
      lyrics: newLyrics,
    });
    setSongs([created, ...songs]);
    setSelectedSong(created);
    setNewTitle('');
    setNewLang('');
    setNewLyrics('');
    setShowAdd(false);
  };

  const handleFavorite = async (songId) => {
    if (!songId) return;
    await addFavorite(1, songId);
    const updatedFavs = await getFavorites(1);
    setFavorites(updatedFavs);
  };

  const handleCreatePlaylist = async (e) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    await createPlaylist(newPlaylistName);
    setNewPlaylistName('');
    const updated = await getPlaylists(1);
    setPlaylists(updated);
  };

  const handleAddToPlaylist = async (playlistId) => {
    if (!playlistId || !selectedSong?.id) return;
    await addSongToPlaylist(playlistId, selectedSong.id);
    const updated = await getPlaylists(1);
    setPlaylists(updated);
  };

  const togglePlay = () => {
    if (!audioRef.current || !selectedSong?.audioUrl) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  
  const agentAudioRef = useRef(null);

  const speakPallavi = async () => {
    if (!selectedSong) return;
    if (isSpeaking && agentAudioRef.current) {
      agentAudioRef.current.pause();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    try {
      const artistLabel = selectedSong.artist?.name || selectedSong.artistName || '';
      const res = await fetch('http://localhost:8081/api/genai/sing-tamil', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lyrics: selectedSong.lyrics || '',
          song_title: selectedSong.title || '',
          artist: artistLabel,
        }),
      });
      if (!res.ok) throw new Error('Tamil voice generation failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.playbackRate = voiceRate;
      agentAudioRef.current = audio;
      audio.onended = () => setIsSpeaking(false);
      audio.onerror = () => setIsSpeaking(false);
      await audio.play();
    } catch (err) {
      console.error(err);
      setIsSpeaking(false);
      setAiOutput('Could not play Tamil voice guide. Wait 5 seconds and try again.');
    }
  };

  const runGenAi = async (mode) => {
    if (!selectedSong) return;
    setAiTab(mode);
    setLoadingAi(true);
    setAiOutput('');
    const artistLabel = selectedSong.artist?.name || selectedSong.artistName || '';
    try {
      if (mode === 'translate') {
        const res = await translateLyrics(selectedSong.lyrics, targetLang);
        setAiOutput(res.translation);
      } else if (mode === 'explain') {
        const res = await explainLyrics(selectedSong.lyrics, selectedSong.title, artistLabel);
        setAiOutput(res.explanation);
      } else if (mode === 'mood') {
        const res = await analyzeMood(selectedSong.lyrics, selectedSong.title, artistLabel);
        setAiOutput(res.mood_analysis);
      } else if (mode === 'transliterate') {
        const res = await transliterateLyrics(selectedSong.lyrics);
        setAiOutput(res.transliteration);
      } else if (mode === 'coach') {
        const res = await coachSinging(selectedSong.lyrics, selectedSong.title, artistLabel);
        setAiOutput(res.coaching);
      }
    } catch (err) {
      const detail = err?.response?.data?.detail || err?.response?.data?.message || 'Rate limit or FastAPI error—wait 5 seconds and try again.';
      setAiOutput(`GenAI Notice: ${detail}`);
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col pb-24">
      {/* Hidden Audio Element */}
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => {
          const pct = (e.target.currentTime / (e.target.duration || 1)) * 100;
          setProgress(pct);
        }}
        onEnded={() => setIsPlaying(false)}
      />

      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-indigo-400 font-bold text-xl">
          <Music className="w-6 h-6" />
          <span>LyricVerse</span>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2 w-full max-w-sm">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Filter saved library..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>
          <button type="submit" className="bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-2 rounded-lg text-sm">
            Filter
          </button>
        </form>

        <div className="flex items-center gap-2">
          <button
            onClick={() => { setShowDiscover(!showDiscover); setShowAdd(false); }}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2 rounded-lg text-sm font-medium"
          >
            <Globe className="w-4 h-4" />
            Discover Online
          </button>
          <button
            onClick={() => { setShowAdd(!showAdd); setShowDiscover(false); }}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-2 rounded-lg text-sm"
          >
            <PlusCircle className="w-4 h-4 text-indigo-400" />
            Manual Add
          </button>
        </div>
      </header>

      {/* Online Discovery Drawer (iTunes Audio + LRCLIB Lyrics) */}
      {showDiscover && (
        <div className="bg-slate-900 border-b border-slate-800 p-6 space-y-4">
          <form onSubmit={handleOnlineDiscover} className="flex gap-2 max-w-2xl mx-auto">
            <input
              type="text"
              placeholder="Search any song online (e.g., Munbe Vaa, Shape of You, Kesariya)..."
              value={onlineQuery}
              onChange={(e) => setOnlineQuery(e.target.value)}
              className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500"
            />
            <button type="submit" className="bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 rounded-lg text-sm font-medium">
              {searchingOnline ? 'Searching...' : 'Search Web'}
            </button>
          </form>

          {onlineResults.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-6xl mx-auto pt-2">
              {onlineResults.map((track, idx) => (
                <div key={idx} className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center gap-3">
                  <img
                    src={track.coverUrl || 'https://placehold.co/80x80/1e293b/818cf8?text=Music'}
                    alt={track.title}
                    className="w-16 h-16 rounded-lg object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm truncate">{track.title}</div>
                    <div className="text-xs text-slate-400 truncate">{track.artistName}</div>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={() => setSelectedSong(track)}
                        className="text-xs bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded flex items-center gap-1"
                      >
                        <Play className="w-3 h-3 text-indigo-400" /> Preview
                      </button>
                      <button
                        onClick={() => handleImportOnlineSong(track)}
                        className="text-xs bg-indigo-600 hover:bg-indigo-500 px-2.5 py-1 rounded flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" /> Save
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Manual Add Drawer */}
      {showAdd && (
        <form onSubmit={handleAddSong} className="bg-slate-900 border-b border-slate-800 p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            type="text"
            placeholder="Song Title"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            required
          />
          <input
            type="text"
            placeholder="Language (e.g., Tamil, English, Hindi)"
            value={newLang}
            onChange={(e) => setNewLang(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
          />
          <button type="submit" className="bg-indigo-600 hover:bg-indigo-500 rounded-lg px-4 py-2 text-sm font-medium">
            Save to MySQL
          </button>
          <textarea
            placeholder="Paste song lyrics here..."
            value={newLyrics}
            onChange={(e) => setNewLyrics(e.target.value)}
            rows={3}
            className="md:col-span-3 bg-slate-800 border border-slate-700 rounded-lg p-3 text-sm"
            required
          />
        </form>
      )}

      {/* Main 3-Column Workspace */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 max-w-7xl w-full mx-auto">
        {/* Left Sidebar */}
        <aside className="lg:col-span-3 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-3">Library Songs ({songs.length})</h2>
            <ul className="space-y-2 max-h-80 overflow-y-auto">
              {songs.map((song) => (
                <li
                  key={song.id}
                  onClick={() => { setSelectedSong(song); setAiOutput(''); }}
                  className={`p-2.5 rounded-lg cursor-pointer transition flex items-center gap-2.5 ${
                    selectedSong?.id === song.id
                      ? 'bg-indigo-600/20 border border-indigo-500/50 text-indigo-300'
                      : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  {song.coverUrl && (
                    <img src={song.coverUrl} alt="" className="w-9 h-9 rounded object-cover" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-sm truncate">{song.title}</div>
                    <div className="text-xs text-slate-400 truncate">
                      {song.artist?.name || song.artistName || 'Independent'}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <ListMusic className="w-4 h-4" /> Playlists ({playlists.length})
            </h2>
            {playlists.map((pl) => (
              <div key={pl.id} className="text-sm text-slate-300 flex justify-between">
                <span>{pl.name}</span>
                <span className="text-xs text-slate-500">{pl.songs?.length || 0} songs</span>
              </div>
            ))}
            <form onSubmit={handleCreatePlaylist} className="flex gap-1.5 pt-2">
              <input
                type="text"
                placeholder="New playlist..."
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                className="flex-1 bg-slate-800 border border-slate-700 rounded px-2.5 py-1 text-xs"
              />
              <button type="submit" className="bg-indigo-600 hover:bg-indigo-500 px-2.5 py-1 rounded text-xs">
                +
              </button>
            </form>
            <div className="pt-2 border-t border-slate-800 text-xs text-slate-400">
              Favorites saved: {favorites.length}
            </div>
          </div>
        </aside>

        {/* Center Lyrics Viewer */}
        <section className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col">
          {selectedSong ? (
            <>
              <div className="flex items-start justify-between border-b border-slate-800 pb-4 mb-4 gap-3">
                <div className="flex items-center gap-3">
                  {selectedSong.coverUrl && (
                    <img src={selectedSong.coverUrl} alt="" className="w-14 h-14 rounded-lg object-cover" />
                  )}
                  <div>
                    <h1 className="text-xl font-bold">{selectedSong.title}</h1>
                    <p className="text-sm text-slate-400">
                      {selectedSong.artist?.name || selectedSong.artistName || 'Unknown Artist'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {selectedSong.id && playlists.length > 0 && (
                    <select
                      onChange={(e) => handleAddToPlaylist(e.target.value)}
                      defaultValue=""
                      className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-300"
                    >
                      <option value="" disabled>+ Playlist</option>
                      {playlists.map((pl) => (
                        <option key={pl.id} value={pl.id}>{pl.name}</option>
                      ))}
                    </select>
                  )}
                  {selectedSong.id && (
                    <button
                      onClick={() => handleFavorite(selectedSong.id)}
                      className="p-2 rounded-lg bg-slate-800 hover:bg-rose-500/20 hover:text-rose-400 transition"
                      title="Add to Favorites"
                    >
                      <Heart className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-slate-200 leading-relaxed text-base flex-1 overflow-y-auto">
                {selectedSong.lyrics}
              </pre>
            </>
          ) : (
            <div className="text-slate-500 m-auto">Select a library track or click Discover Online.</div>
          )}
        </section>

        {/* Right Gemini GenAI Studio */}
        <section className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col">
          <div className="flex items-center gap-2 text-indigo-400 font-semibold mb-4">
            <Sparkles className="w-5 h-5" />
            <h2>Gemini GenAI Studio</h2>
          </div>

          <div className="space-y-2.5 mb-4">
            <div className="flex gap-2">
              <select
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm flex-1"
              >
                <option value="English">English</option>
                <option value="Tamil">Tamil</option>
                <option value="Hindi">Hindi</option>
                <option value="Spanish">Spanish</option>
                <option value="French">French</option>
                <option value="Japanese">Japanese</option>
              </select>
              <button
                onClick={() => runGenAi('translate')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium ${
                  aiTab === 'translate' ? 'bg-indigo-600' : 'bg-slate-800 hover:bg-slate-700'
                }`}
              >
                <Languages className="w-4 h-4" /> Translate
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => runGenAi('coach')}
                className={`col-span-2 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold ${
                  aiTab === 'coach' ? 'bg-emerald-600 text-white' : 'bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30'
                }`}
              >
                <Mic className="w-4 h-4" /> Vocal Coach: How to Sing & Pronounce (Pallavi & Saranam)
              </button>
              <div className="col-span-2 flex gap-2">
                <button
                  onClick={speakPallavi}
                  className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${
                    isSpeaking ? 'bg-amber-600 text-white' : 'bg-amber-500/20 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30'
                  }`}
                >
                  <Volume2 className="w-4 h-4" /> {isSpeaking ? 'Stop Agent Voice' : 'Tamil Vocalist: Sing Pallavi Aloud'}
                </button>
                <select
                  value={voiceRate}
                  onChange={(e) => setVoiceRate(parseFloat(e.target.value))}
                  className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-300"
                  title="Vocal Practice Speed"
                >
                  <option value={0.7}>0.7x Slow</option>
                  <option value={0.85}>0.85x Practice</option>
                  <option value={1.0}>1.0x Normal</option>
                </select>
              </div>
              <button
                onClick={() => runGenAi('explain')}
                className={`flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-xs font-medium ${
                  aiTab === 'explain' ? 'bg-indigo-600' : 'bg-slate-800 hover:bg-slate-700'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" /> Explain
              </button>
              <button
                onClick={() => runGenAi('mood')}
                className={`flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-xs font-medium ${
                  aiTab === 'mood' ? 'bg-indigo-600' : 'bg-slate-800 hover:bg-slate-700'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" /> Mood
              </button>
              <button
                onClick={() => runGenAi('transliterate')}
                className={`flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-xs font-medium ${
                  aiTab === 'transliterate' ? 'bg-indigo-600' : 'bg-slate-800 hover:bg-slate-700'
                }`}
              >
                <Type className="w-3.5 h-3.5" /> Sing-Along
              </button>
            </div>
          </div>

          <div className="flex-1 bg-slate-950 border border-slate-800 rounded-lg p-4 overflow-y-auto text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
            {loadingAi ? (
              <div className="text-indigo-400 animate-pulse">Analyzing lyrics with Gemini...</div>
            ) : aiOutput ? (
              aiOutput
            ) : (
              <span className="text-slate-500">
                Choose Translate, Explain, Mood, or Sing-Along (phonetic English) to run Gemini on the selected song.
              </span>
            )}
          </div>
        </section>
      </main>

      {/* Sticky Bottom Audio Player */}
      <footer className="fixed bottom-0 inset-x-0 bg-slate-900/95 border-t border-slate-800 backdrop-blur px-6 py-3 flex items-center justify-between gap-6">
        <div className="flex items-center gap-3 w-64 min-w-0">
          <img
            src={selectedSong?.coverUrl || 'https://placehold.co/48x48/1e293b/818cf8?text=?'}
            alt=""
            className="w-11 h-11 rounded-lg object-cover"
          />
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate">{selectedSong?.title || 'No track selected'}</div>
            <div className="text-xs text-slate-400 truncate">
              {selectedSong?.artist?.name || selectedSong?.artistName || 'LyricVerse Audio'}
            </div>
          </div>
        </div>

        <div className="flex-1 max-w-xl flex flex-col items-center gap-1.5">
          <button
            onClick={togglePlay}
            disabled={!selectedSong?.audioUrl}
            className={`p-2.5 rounded-full transition ${
              selectedSong?.audioUrl
                ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                : 'bg-slate-800 text-slate-600 cursor-not-allowed'
            }`}
            title={selectedSong?.audioUrl ? 'Play / Pause Preview' : 'No audio preview for manual entry'}
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          </button>
          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div className="bg-indigo-500 h-full transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="flex items-center gap-2 text-slate-400 w-40 justify-end">
          <Volume2 className="w-4 h-4" />
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            defaultValue="0.8"
            onChange={(e) => { if (audioRef.current) audioRef.current.volume = e.target.value; }}
            className="w-24 accent-indigo-500"
          />
        </div>
      </footer>
    </div>
  );
}
