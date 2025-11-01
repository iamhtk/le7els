import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Search, Music, Mic, Sparkles, TrendingUp, Heart, 
  Download, Play, Pause, Volume2, X, Plus, Tag,
  Star, Trash2, Filter, BarChart3, Settings,
  Home, Library, ListMusic, Brain, ChevronDown,
  ExternalLink, Clock, Zap, Radio, Upload, FileDown,
  Edit3, Save
} from 'lucide-react'

// Spotify API Configuration
const SPOTIFY_CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID
const SPOTIFY_REDIRECT_URI = 'http://localhost:5173'
const SPOTIFY_SCOPES = 'user-read-private user-read-email playlist-modify-public playlist-modify-private'

// AudD API Configuration
const AUDD_API_TOKEN = import.meta.env.VITE_AUDD_API_TOKEN

function App() {
  // Auth State
  const [spotifyToken, setSpotifyToken] = useState(null)
  const [user, setUser] = useState(null)

  // Navigation State
  const [currentView, setCurrentView] = useState('home')

  // Search State
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [isSearching, setIsSearching] = useState(false)

  // Library State
  const [library, setLibrary] = useState([])
  const [playlists, setPlaylists] = useState([])
  const [selectedPlaylist, setSelectedPlaylist] = useState(null)

  // Manual Add State
  const [showManualAdd, setShowManualAdd] = useState(false)
  const [manualTrack, setManualTrack] = useState({
    name: '',
    artist: '',
    album: '',
    bpm: '',
    key: '',
    genre: null,
    mood: null
  })

  // Identify (Shazam) State
  const [isListening, setIsListening] = useState(false)
  const [identifyProgress, setIdentifyProgress] = useState(0)
  const [identifiedSong, setIdentifiedSong] = useState(null)
  const [identifyHistory, setIdentifyHistory] = useState([])

  // AI State
  const [aiGenerating, setAiGenerating] = useState(false)
  const [aiSetlist, setAiSetlist] = useState(null)

  // Playback State
  const [currentlyPlaying, setCurrentlyPlaying] = useState(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const audioRef = useRef(null)

  // Mood Categories (AI-detected emotions)
  const moods = [
    { emoji: '🔥', name: 'Euphoric', color: '#FF6B6B' },
    { emoji: '⚡', name: 'Energetic', color: '#4ECDC4' },
    { emoji: '😤', name: 'Aggressive', color: '#FF4757' },
    { emoji: '💙', name: 'Melancholic', color: '#3742FA' },
    { emoji: '😌', name: 'Chill', color: '#48DBfB' },
    { emoji: '🎭', name: 'Emotional', color: '#B53471' },
    { emoji: '🌙', name: 'Ambient', color: '#5F27CD' },
    { emoji: '🎉', name: 'Party', color: '#00D2D3' }
  ]

  // EDM Genres (Music styles)
  const edmGenres = [
    // House Family
    { name: 'Progressive House', color: '#FF6B6B', emoji: '🏠' },
    { name: 'Big Room House', color: '#FF8E53', emoji: '🏟️' },
    { name: 'Future House', color: '#FEA47F', emoji: '🚀' },
    { name: 'Deep House', color: '#25CCF7', emoji: '🌊' },
    { name: 'Tech House', color: '#EAB543', emoji: '⚙️' },
    { name: 'Electro House', color: '#55E6C1', emoji: '⚡' },
    { name: 'Tropical House', color: '#F8B500', emoji: '🌴' },
    
    // Trance Family
    { name: 'Trance', color: '#5F27CD', emoji: '🌀' },
    { name: 'Progressive Trance', color: '#6C5CE7', emoji: '🔮' },
    { name: 'Uplifting Trance', color: '#A29BFE', emoji: '☀️' },
    { name: 'Psy Trance', color: '#FD79A8', emoji: '🍄' },
    
    // Bass Family
    { name: 'Dubstep', color: '#6C5CE7', emoji: '🔊' },
    { name: 'Future Bass', color: '#74B9FF', emoji: '✨' },
    { name: 'Trap', color: '#FF7675', emoji: '🎯' },
    { name: 'Drum & Bass', color: '#00B894', emoji: '🥁' },
    { name: 'Riddim', color: '#FDCB6E', emoji: '💀' },
    
    // Techno Family
    { name: 'Techno', color: '#2D3436', emoji: '🏭' },
    { name: 'Melodic Techno', color: '#636E72', emoji: '🎹' },
    { name: 'Hard Techno', color: '#000000', emoji: '⚫' },
    
    // Other
    { name: 'Breaks', color: '#00CEC9', emoji: '💥' },
    { name: 'Hardstyle', color: '#D63031', emoji: '💪' },
    { name: 'UK Garage', color: '#FDCB6E', emoji: '🇬🇧' },
    { name: 'Downtempo', color: '#74B9FF', emoji: '🌙' },
    { name: 'Other', color: '#95A5A6', emoji: '🎵' }
  ]

  // Load library from localStorage
  useEffect(() => {
    const savedLibrary = localStorage.getItem('le7els_library')
    const savedPlaylists = localStorage.getItem('le7els_playlists')
    const savedHistory = localStorage.getItem('le7els_identify_history')
    
    if (savedLibrary) setLibrary(JSON.parse(savedLibrary))
    if (savedPlaylists) setPlaylists(JSON.parse(savedPlaylists))
    if (savedHistory) setIdentifyHistory(JSON.parse(savedHistory))
  }, [])

  // Save library to localStorage
  useEffect(() => {
    localStorage.setItem('le7els_library', JSON.stringify(library))
  }, [library])

  useEffect(() => {
    localStorage.setItem('le7els_playlists', JSON.stringify(playlists))
  }, [playlists])

  useEffect(() => {
    localStorage.setItem('le7els_identify_history', JSON.stringify(identifyHistory))
  }, [identifyHistory])

  // Check for Spotify token in URL
  useEffect(() => {
    const hash = window.location.hash
    if (hash) {
      const token = new URLSearchParams(hash.substring(1)).get('access_token')
      if (token) {
        setSpotifyToken(token)
        window.location.hash = ''
        fetchUserProfile(token)
      }
    }
  }, [])

  // Fetch user profile
  const fetchUserProfile = async (token) => {
    try {
      const response = await fetch('https://api.spotify.com/v1/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const data = await response.json()
      setUser(data)
    } catch (error) {
      console.error('Error fetching user profile:', error)
    }
  }

  // Spotify Login
  const loginToSpotify = () => {
    const authUrl = `https://accounts.spotify.com/authorize?client_id=${SPOTIFY_CLIENT_ID}&response_type=token&redirect_uri=${encodeURIComponent(SPOTIFY_REDIRECT_URI)}&scope=${encodeURIComponent(SPOTIFY_SCOPES)}`
    window.location.href = authUrl
  }

  // Search Spotify
  const searchSpotify = async (query) => {
    if (!query.trim()) return
    
    // If no real Spotify token, show message
    if (!spotifyToken || spotifyToken === 'demo') {
      alert('Connect with Spotify to search for music!')
      return
    }
    
    setIsSearching(true)
    try {
      const response = await fetch(
        `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track&limit=20`,
        { headers: { 'Authorization': `Bearer ${spotifyToken}` } }
      )
      const data = await response.json()
      
      // Fetch audio features for each track
      const trackIds = data.tracks.items.map(t => t.id).join(',')
      const featuresResponse = await fetch(
        `https://api.spotify.com/v1/audio-features?ids=${trackIds}`,
        { headers: { 'Authorization': `Bearer ${spotifyToken}` } }
      )
      const featuresData = await featuresResponse.json()
      
      // Combine track info with audio features
      const tracksWithFeatures = data.tracks.items.map((track, index) => ({
        ...track,
        audioFeatures: featuresData.audio_features[index]
      }))
      
      setSearchResults(tracksWithFeatures)
    } catch (error) {
      console.error('Error searching Spotify:', error)
    }
    setIsSearching(false)
  }

  // Detect mood from audio features (EMOTION/ENERGY)
  const detectMood = (features) => {
    if (!features) return moods[4] // Default to Chill
    
    const { energy, valence, danceability } = features
    
    if (energy > 0.7 && valence > 0.6) return moods[0] // Euphoric
    if (energy > 0.7 && valence > 0.4) return moods[1] // Energetic
    if (energy > 0.7 && valence < 0.4) return moods[2] // Aggressive
    if (energy < 0.4 && valence < 0.4) return moods[3] // Melancholic
    if (energy < 0.4 && valence > 0.6) return moods[4] // Chill
    if (energy > 0.5 && valence < 0.5) return moods[5] // Emotional
    if (energy < 0.3) return moods[6] // Ambient
    if (danceability > 0.8 && energy > 0.7) return moods[7] // Party
    
    return moods[4] // Default
  }

  // Detect genre from Spotify data and audio features (MUSIC STYLE)
  const detectGenre = (track) => {
    // Try to get genre from Spotify artist/album
    const spotifyGenres = track.artists?.[0]?.genres || []
    
    // Map Spotify genres to our EDM genres
    const genreMapping = {
      'progressive house': 'Progressive House',
      'big room': 'Big Room House',
      'future house': 'Future House',
      'deep house': 'Deep House',
      'tech house': 'Tech House',
      'electro house': 'Electro House',
      'tropical house': 'Tropical House',
      'trance': 'Trance',
      'progressive trance': 'Progressive Trance',
      'uplifting trance': 'Uplifting Trance',
      'psytrance': 'Psy Trance',
      'psy-trance': 'Psy Trance',
      'dubstep': 'Dubstep',
      'future bass': 'Future Bass',
      'trap': 'Trap',
      'drum and bass': 'Drum & Bass',
      'dnb': 'Drum & Bass',
      'riddim': 'Riddim',
      'techno': 'Techno',
      'melodic techno': 'Melodic Techno',
      'hard techno': 'Hard Techno',
      'breaks': 'Breaks',
      'hardstyle': 'Hardstyle',
      'uk garage': 'UK Garage',
      'downtempo': 'Downtempo'
    }
    
    // Try to match Spotify genre to our genres
    for (const spotifyGenre of spotifyGenres) {
      const normalized = spotifyGenre.toLowerCase()
      for (const [key, value] of Object.entries(genreMapping)) {
        if (normalized.includes(key)) {
          return edmGenres.find(g => g.name === value)
        }
      }
    }
    
    // If no match, try to infer from audio features
    const { energy, tempo } = track.audioFeatures || {}
    
    if (!tempo) return edmGenres.find(g => g.name === 'Other')
    
    if (tempo > 170) return edmGenres.find(g => g.name === 'Drum & Bass')
    if (tempo > 140 && energy > 0.8) return edmGenres.find(g => g.name === 'Hardstyle')
    if (tempo >= 128 && tempo <= 132 && energy > 0.7) return edmGenres.find(g => g.name === 'Progressive House')
    if (tempo >= 135 && tempo <= 140 && energy > 0.6) return edmGenres.find(g => g.name === 'Trance')
    if (tempo >= 120 && tempo <= 128 && energy > 0.8) return edmGenres.find(g => g.name === 'Techno')
    if (tempo >= 140 && tempo <= 150 && energy > 0.9) return edmGenres.find(g => g.name === 'Dubstep')
    if (energy < 0.4) return edmGenres.find(g => g.name === 'Downtempo')
    
    // Default
    return edmGenres.find(g => g.name === 'Other')
  }

  // Add to library (from Spotify)
  const addToLibrary = (track) => {
    const mood = detectMood(track.audioFeatures)
    const genre = detectGenre(track)
    
    const newTrack = {
      id: track.id || Date.now().toString(),
      name: track.name,
      artist: track.artists[0].name,
      album: track.album.name,
      albumArt: track.album.images[0]?.url,
      duration: track.duration_ms,
      previewUrl: track.preview_url,
      spotifyUrl: track.external_urls?.spotify,
      bpm: track.audioFeatures?.tempo ? Math.round(track.audioFeatures.tempo) : null,
      key: track.audioFeatures?.key ?? null,
      energy: track.audioFeatures?.energy ?? null,
      mood: mood,
      genre: genre,
      rating: 0,
      color: null,
      tags: [],
      notes: '',
      dateAdded: new Date().toISOString()
    }
    
    // Check if already in library
    if (library.some(t => t.id === newTrack.id)) {
      alert('Track already in library!')
      return
    }
    
    setLibrary([...library, newTrack])
  }

  // Add manual track
  const addManualTrack = () => {
    if (!manualTrack.name || !manualTrack.artist) {
      alert('Please enter at least track name and artist')
      return
    }

    const newTrack = {
      id: Date.now().toString(),
      name: manualTrack.name,
      artist: manualTrack.artist,
      album: manualTrack.album || 'Unknown Album',
      albumArt: null,
      duration: 0,
      previewUrl: null,
      spotifyUrl: null,
      bpm: manualTrack.bpm ? parseInt(manualTrack.bpm) : null,
      key: manualTrack.key || null,
      energy: null,
      mood: manualTrack.mood,
      genre: manualTrack.genre,
      rating: 0,
      color: null,
      tags: [],
      notes: '',
      dateAdded: new Date().toISOString()
    }

    setLibrary([...library, newTrack])
    setShowManualAdd(false)
    setManualTrack({
      name: '',
      artist: '',
      album: '',
      bpm: '',
      key: '',
      genre: null,
      mood: null
    })
  }

  // Export library
  const exportLibrary = () => {
    const dataStr = JSON.stringify(library, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = `le7els-library-${new Date().toISOString().split('T')[0]}.json`
    link.click()
  }

  // Import library
  const importLibrary = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const imported = JSON.parse(e.target.result)
        if (Array.isArray(imported)) {
          setLibrary([...library, ...imported])
          alert(`Imported ${imported.length} tracks!`)
        }
      } catch (error) {
        alert('Error importing file. Please check the format.')
      }
    }
    reader.readAsText(file)
  }

  // Remove from library
  const removeFromLibrary = (trackId) => {
    setLibrary(library.filter(t => t.id !== trackId))
  }

  // Update track in library
  const updateTrack = (trackId, updates) => {
    setLibrary(library.map(t => t.id === trackId ? { ...t, ...updates } : t))
  }

  // Play preview
  const playPreview = (track) => {
    if (!track.previewUrl) {
      alert('No preview available for this track')
      return
    }
    
    if (currentlyPlaying?.id === track.id && isPlaying) {
      audioRef.current?.pause()
      setIsPlaying(false)
    } else {
      if (audioRef.current) {
        audioRef.current.src = track.previewUrl
        audioRef.current.play()
        setIsPlaying(true)
        setCurrentlyPlaying(track)
      }
    }
  }

  // Identify song (Shazam-like)
  const identifySong = async () => {
    setIsListening(true)
    setIdentifyProgress(0)
    
    try {
      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      const audioChunks = []
      
      mediaRecorder.ondataavailable = (event) => {
        audioChunks.push(event.data)
      }
      
      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunks, { type: 'audio/wav' })
        
        // Send to AudD API
        const formData = new FormData()
        formData.append('api_token', AUDD_API_TOKEN)
        formData.append('audio', audioBlob)
        formData.append('return', 'spotify')
        
        try {
          const response = await fetch('https://api.audd.io/', {
            method: 'POST',
            body: formData
          })
          const data = await response.json()
          
          if (data.status === 'success' && data.result) {
            const song = data.result
            setIdentifiedSong({
              title: song.title,
              artist: song.artist,
              album: song.album,
              releaseDate: song.release_date,
              spotifyId: song.spotify?.id,
              albumArt: song.spotify?.album?.images?.[0]?.url
            })
            
            // Add to history
            setIdentifyHistory([
              { ...song, timestamp: new Date().toISOString() },
              ...identifyHistory.slice(0, 19) // Keep last 20
            ])
          } else {
            alert('Could not identify the song. Try again!')
          }
        } catch (error) {
          console.error('Error identifying song:', error)
          alert('Error identifying song. Please try again.')
        }
        
        setIsListening(false)
        setIdentifyProgress(0)
        stream.getTracks().forEach(track => track.stop())
      }
      
      // Record for 10 seconds
      mediaRecorder.start()
      
      const progressInterval = setInterval(() => {
        setIdentifyProgress(prev => {
          if (prev >= 100) {
            clearInterval(progressInterval)
            return 100
          }
          return prev + 10
        })
      }, 1000)
      
      setTimeout(() => {
        mediaRecorder.stop()
        clearInterval(progressInterval)
      }, 10000)
      
    } catch (error) {
      console.error('Error accessing microphone:', error)
      alert('Could not access microphone. Please grant permission.')
      setIsListening(false)
      setIdentifyProgress(0)
    }
  }

  // Generate AI Set
  const generateAISet = () => {
    if (library.length < 10) {
      alert('Add at least 10 tracks to your library to generate a set!')
      return
    }
    
    setAiGenerating(true)
    
    // Simulate AI generation
    setTimeout(() => {
      // Simple algorithm: sort by energy, then by key compatibility
      const sorted = [...library]
        .filter(t => t.bpm && t.key !== null)
        .sort((a, b) => {
          // Sort by energy first
          const energyDiff = (b.energy || 0) - (a.energy || 0)
          if (Math.abs(energyDiff) > 0.1) return energyDiff
          
          // Then by key (Camelot wheel logic would go here)
          return 0
        })
        .slice(0, 15)
      
      setAiSetlist(sorted)
      setAiGenerating(false)
      setCurrentView('ai-set')
    }, 2000)
  }

  // Format duration
  const formatDuration = (ms) => {
    const minutes = Math.floor(ms / 60000)
    const seconds = ((ms % 60000) / 1000).toFixed(0)
    return `${minutes}:${seconds.padStart(2, '0')}`
  }

  // Calculate library stats
  const getLibraryStats = () => {
    if (library.length === 0) return null
    
    const avgBpm = library.reduce((sum, t) => sum + (t.bpm || 0), 0) / library.filter(t => t.bpm).length
    const avgEnergy = library.reduce((sum, t) => sum + (t.energy || 0), 0) / library.filter(t => t.energy).length
    
    const moodCounts = {}
    library.forEach(t => {
      const moodName = t.mood?.name || 'Unknown'
      moodCounts[moodName] = (moodCounts[moodName] || 0) + 1
    })
    
    const genreCounts = {}
    library.forEach(t => {
      const genreName = t.genre?.name || 'Unknown'
      genreCounts[genreName] = (genreCounts[genreName] || 0) + 1
    })
    
    const topMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0]
    const topGenre = Object.entries(genreCounts).sort((a, b) => b[1] - a[1])[0]
    
    return {
      totalTracks: library.length,
      avgBpm: Math.round(avgBpm) || 0,
      avgEnergy: (avgEnergy * 100).toFixed(0) || 0,
      topMood: topMood ? topMood[0] : 'Unknown',
      topGenre: topGenre ? topGenre[0] : 'Unknown',
      moodCounts,
      genreCounts
    }
  }

  const stats = getLibraryStats()

  // Login screen with Skip option
  if (!spotifyToken) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px'
      }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            textAlign: 'center',
            maxWidth: '500px'
          }}
        >
          {/* Logo */}
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2 }}
            style={{
              fontSize: '80px',
              fontWeight: '800',
              marginBottom: '16px',
              background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.02em'
            }}
          >
            LE<span style={{ color: 'var(--primary)' }}>7</span>ELS
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            style={{
              fontSize: '14px',
              color: 'var(--text-secondary)',
              marginBottom: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
          >
            <span style={{ fontSize: '20px' }}>▲</span>
            In memory of Avicii
          </motion.div>
          
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            style={{
              fontSize: '18px',
              color: 'var(--text-secondary)',
              marginBottom: '40px'
            }}
          >
            AI-powered DJ library organizer with song identification
          </motion.p>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={loginToSpotify}
              style={{
                padding: '16px 32px',
                fontSize: '16px',
                fontWeight: '600',
                background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                color: 'white',
                border: 'none',
                borderRadius: 'var(--radius-lg)',
                cursor: 'pointer',
                boxShadow: 'var(--shadow-glow)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px'
              }}
            >
              <Music size={20} />
              Connect with Spotify
            </motion.button>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setSpotifyToken('demo')}
              style={{
                padding: '16px 32px',
                fontSize: '16px',
                fontWeight: '600',
                background: 'transparent',
                color: 'var(--text-primary)',
                border: '2px solid var(--border)',
                borderRadius: 'var(--radius-lg)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px'
              }}
            >
              Continue without Spotify
            </motion.button>
          </div>
          
          <p style={{
            fontSize: '12px',
            color: 'var(--text-muted)'
          }}>
            Spotify gives you access to search and audio features. You can still use the app without it!
          </p>
        </motion.div>
      </div>
    )
  }

  // Main App UI
  return (
    <div style={{
      display: 'flex',
      height: '100vh',
      overflow: 'hidden'
    }}>
      {/* Audio element */}
      <audio ref={audioRef} onEnded={() => setIsPlaying(false)} />
      
      {/* Sidebar */}
      <div className="glass" style={{
        width: '240px',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        borderRight: '1px solid var(--border)',
        flexShrink: 0
      }}>
        {/* Logo */}
        <div style={{
          fontSize: '28px',
          fontWeight: '800',
          marginBottom: '24px',
          background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          LE<span style={{ color: 'var(--primary)' }}>7</span>ELS
        </div>
        
        {/* Navigation */}
        {[
          { id: 'home', icon: Home, label: 'Home' },
          { id: 'search', icon: Search, label: 'Search' },
          { id: 'identify', icon: Mic, label: 'Identify' },
          { id: 'library', icon: Library, label: 'Library' },
          { id: 'playlists', icon: ListMusic, label: 'Playlists' },
          { id: 'ai', icon: Brain, label: 'AI Tools' },
          { id: 'insights', icon: BarChart3, label: 'Insights' }
        ].map(item => (
          <motion.button
            key={item.id}
            whileHover={{ x: 4 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setCurrentView(item.id)}
            style={{
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              background: currentView === item.id ? 'var(--bg-glass)' : 'transparent',
              border: 'none',
              borderRadius: 'var(--radius-md)',
              color: currentView === item.id ? 'var(--text-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: currentView === item.id ? '600' : '500',
              textAlign: 'left'
            }}
          >
            <item.icon size={18} />
            {item.label}
          </motion.button>
        ))}
        
        <div style={{ flex: 1 }} />
        
        {/* User info */}
        {user ? (
          <div style={{
            padding: '12px',
            background: 'var(--bg-glass)',
            borderRadius: 'var(--radius-md)',
            fontSize: '12px',
            color: 'var(--text-secondary)'
          }}>
            <div style={{ fontWeight: '600', color: 'var(--text-primary)', marginBottom: '4px' }}>
              {user.display_name}
            </div>
            <div>{library.length} tracks in library</div>
          </div>
        ) : (
          <div style={{
            padding: '12px',
            background: 'var(--bg-glass)',
            borderRadius: 'var(--radius-md)',
            fontSize: '12px',
            color: 'var(--text-secondary)'
          }}>
            <div style={{ fontWeight: '600', color: 'var(--text-primary)', marginBottom: '4px' }}>
              Demo Mode
            </div>
            <div>{library.length} tracks in library</div>
          </div>
        )}
      </div>
      
      {/* Main Content */}
      <div style={{
        flex: 1,
        overflow: 'auto',
        padding: '40px'
      }}>
        <AnimatePresence mode="wait">
          {/* HOME VIEW */}
          {currentView === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <h1 style={{ fontSize: '48px', fontWeight: '800', marginBottom: '8px', color: 'var(--text-primary)' }}>
                Welcome back 🎵
              </h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '18px', marginBottom: '40px' }}>
                Your music, organized and ready to play
              </p>
              
              {/* Quick Stats */}
              {stats && (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '16px',
                  marginBottom: '32px'
                }}>
                  <div className="glass" style={{
                    padding: '24px',
                    borderRadius: 'var(--radius-lg)'
                  }}>
                    <div style={{ fontSize: '32px', fontWeight: '700', marginBottom: '8px' }}>
                      {stats.totalTracks}
                    </div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                      Total Tracks
                    </div>
                  </div>
                  
                  <div className="glass" style={{
                    padding: '24px',
                    borderRadius: 'var(--radius-lg)'
                  }}>
                    <div style={{ fontSize: '32px', fontWeight: '700', marginBottom: '8px' }}>
                      {stats.avgBpm}
                    </div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                      Avg BPM
                    </div>
                  </div>
                  
                  <div className="glass" style={{
                    padding: '24px',
                    borderRadius: 'var(--radius-lg)'
                  }}>
                    <div style={{ fontSize: '32px', fontWeight: '700', marginBottom: '8px' }}>
                      {stats.avgEnergy}%
                    </div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                      Avg Energy
                    </div>
                  </div>
                  
                  <div className="glass" style={{
                    padding: '24px',
                    borderRadius: 'var(--radius-lg)'
                  }}>
                    <div style={{ fontSize: '32px', fontWeight: '700', marginBottom: '8px' }}>
                      {stats.topMood}
                    </div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                      Top Mood
                    </div>
                  </div>
                </div>
              )}
              
              {/* Quick Actions */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                gap: '16px'
              }}>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setCurrentView('search')}
                  className="glass"
                  style={{
                    padding: '24px',
                    borderRadius: 'var(--radius-lg)',
                    border: 'none',
                    cursor: 'pointer',
                    textAlign: 'left',
                    background: 'linear-gradient(135deg, rgba(107, 70, 193, 0.1), rgba(0, 212, 255, 0.1))'
                  }}
                >
                  <Search size={24} style={{ marginBottom: '12px', color: 'var(--primary)' }} />
                  <div style={{ fontSize: '18px', fontWeight: '600', marginBottom: '4px', color: 'var(--text-primary)' }}>
                    Search Music
                  </div>
                  <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                    Find and add tracks to your library
                  </div>
                </motion.button>
                
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setCurrentView('identify')}
                  className="glass"
                  style={{
                    padding: '24px',
                    borderRadius: 'var(--radius-lg)',
                    border: 'none',
                    cursor: 'pointer',
                    textAlign: 'left',
                    background: 'linear-gradient(135deg, rgba(255, 0, 110, 0.1), rgba(107, 70, 193, 0.1))'
                  }}
                >
                  <Mic size={24} style={{ marginBottom: '12px', color: 'var(--accent)' }} />
                  <div style={{ fontSize: '18px', fontWeight: '600', marginBottom: '4px', color: 'var(--text-primary)' }}>
                    Identify Song
                  </div>
                  <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                    Shazam-like song recognition
                  </div>
                </motion.button>
                
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={generateAISet}
                  className="glass"
                  style={{
                    padding: '24px',
                    borderRadius: 'var(--radius-lg)',
                    border: 'none',
                    cursor: 'pointer',
                    textAlign: 'left',
                    background: 'linear-gradient(135deg, rgba(0, 212, 255, 0.1), rgba(107, 70, 193, 0.1))'
                  }}
                >
                  <Sparkles size={24} style={{ marginBottom: '12px', color: 'var(--secondary)' }} />
                  <div style={{ fontSize: '18px', fontWeight: '600', marginBottom: '4px', color: 'var(--text-primary)' }}>
                    Generate AI Set
                  </div>
                  <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                    Let AI create your perfect mix
                  </div>
                </motion.button>
              </div>
              
              {/* Recent Additions */}
              {library.length > 0 && (
                <div style={{ marginTop: '40px' }}>
                  <h2 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '16px', color: 'var(--text-primary)' }}>
                    Recently Added
                  </h2>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                    gap: '16px'
                  }}>
                    {library.slice(0, 6).reverse().map(track => (
                      <motion.div
                        key={track.id}
                        whileHover={{ scale: 1.05 }}
                        className="glass"
                        style={{
                          padding: '12px',
                          borderRadius: 'var(--radius-md)',
                          cursor: 'pointer'
                        }}
                        onClick={() => track.previewUrl && playPreview(track)}
                      >
                        {track.albumArt ? (
                          <img
                            src={track.albumArt}
                            alt={track.name}
                            style={{
                              width: '100%',
                              aspectRatio: '1',
                              borderRadius: 'var(--radius-sm)',
                              marginBottom: '8px'
                            }}
                          />
                        ) : (
                          <div style={{
                            width: '100%',
                            aspectRatio: '1',
                            borderRadius: 'var(--radius-sm)',
                            marginBottom: '8px',
                            background: 'var(--bg-glass)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}>
                            <Music size={32} style={{ color: 'var(--text-muted)' }} />
                          </div>
                        )}
                        <div style={{
                          fontSize: '14px',
                          fontWeight: '600',
                          marginBottom: '4px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>
                          {track.name}
                        </div>
                        <div style={{
                          fontSize: '12px',
                          color: 'var(--text-secondary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>
                          {track.artist}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
          
          {/* SEARCH VIEW */}
          {currentView === 'search' && (
            <motion.div
              key="search"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <h1 style={{ fontSize: '48px', fontWeight: '800', marginBottom: '24px', color: 'var(--text-primary)' }}>
                Search Music
              </h1>
              
              {/* Search bar */}
              <div style={{ position: 'relative', marginBottom: '32px' }}>
                <input
                  type="text"
                  placeholder="Search for songs, artists, or albums..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && searchSpotify(searchQuery)}
                  className="glass"
                  style={{
                    width: '100%',
                    padding: '16px 120px 16px 48px',
                    fontSize: '16px',
                    border: 'none',
                    borderRadius: 'var(--radius-lg)',
                    color: 'var(--text-primary)',
                    background: 'var(--bg-glass)'
                  }}
                />
                <Search
                  size={20}
                  style={{
                    position: 'absolute',
                    left: '16px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-secondary)'
                  }}
                />
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => searchSpotify(searchQuery)}
                  style={{
                    position: 'absolute',
                    right: '8px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    padding: '8px 16px',
                    background: 'var(--primary)',
                    border: 'none',
                    borderRadius: 'var(--radius-sm)',
                    color: 'white',
                    cursor: 'pointer',
                    fontWeight: '600'
                  }}
                >
                  Search
                </motion.button>
              </div>
              
              {/* Manual Add Button */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowManualAdd(true)}
                style={{
                  padding: '12px 24px',
                  background: 'var(--bg-glass)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                  fontWeight: '600',
                  marginBottom: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <Plus size={18} />
                Add Track Manually
              </motion.button>
              
              {/* Manual Add Modal */}
              <AnimatePresence>
                {showManualAdd && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    style={{
                      position: 'fixed',
                      inset: 0,
                      background: 'rgba(0, 0, 0, 0.8)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 1000,
                      padding: '20px'
                    }}
                    onClick={() => setShowManualAdd(false)}
                  >
                    <motion.div
                      initial={{ scale: 0.9, y: 20 }}
                      animate={{ scale: 1, y: 0 }}
                      exit={{ scale: 0.9, y: 20 }}
                      className="glass"
                      style={{
                        padding: '32px',
                        borderRadius: 'var(--radius-lg)',
                        maxWidth: '500px',
                        width: '100%'
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <h2 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '24px', color: 'var(--text-primary)' }}>
                        Add Track Manually
                      </h2>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <input
                          type="text"
                          placeholder="Track Name *"
                          value={manualTrack.name}
                          onChange={(e) => setManualTrack({ ...manualTrack, name: e.target.value })}
                          className="glass"
                          style={{
                            padding: '12px',
                            fontSize: '14px',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius-sm)',
                            color: 'var(--text-primary)',
                            background: 'var(--bg-glass)'
                          }}
                        />
                        
                        <input
                          type="text"
                          placeholder="Artist Name *"
                          value={manualTrack.artist}
                          onChange={(e) => setManualTrack({ ...manualTrack, artist: e.target.value })}
                          className="glass"
                          style={{
                            padding: '12px',
                            fontSize: '14px',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius-sm)',
                            color: 'var(--text-primary)',
                            background: 'var(--bg-glass)'
                          }}
                        />
                        
                        <input
                          type="text"
                          placeholder="Album Name"
                          value={manualTrack.album}
                          onChange={(e) => setManualTrack({ ...manualTrack, album: e.target.value })}
                          className="glass"
                          style={{
                            padding: '12px',
                            fontSize: '14px',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius-sm)',
                            color: 'var(--text-primary)',
                            background: 'var(--bg-glass)'
                          }}
                        />
                        
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                          <input
                            type="number"
                            placeholder="BPM"
                            value={manualTrack.bpm}
                            onChange={(e) => setManualTrack({ ...manualTrack, bpm: e.target.value })}
                            className="glass"
                            style={{
                              padding: '12px',
                              fontSize: '14px',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--radius-sm)',
                              color: 'var(--text-primary)',
                              background: 'var(--bg-glass)'
                            }}
                          />
                          
                          <input
                            type="text"
                            placeholder="Key (e.g. Am)"
                            value={manualTrack.key}
                            onChange={(e) => setManualTrack({ ...manualTrack, key: e.target.value })}
                            className="glass"
                            style={{
                              padding: '12px',
                              fontSize: '14px',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--radius-sm)',
                              color: 'var(--text-primary)',
                              background: 'var(--bg-glass)'
                            }}
                          />
                        </div>
                        
                        <select
                          value={manualTrack.genre?.name || ''}
                          onChange={(e) => setManualTrack({ 
                            ...manualTrack, 
                            genre: edmGenres.find(g => g.name === e.target.value) 
                          })}
                          className="glass"
                          style={{
                            padding: '12px',
                            fontSize: '14px',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius-sm)',
                            color: 'var(--text-primary)',
                            background: 'var(--bg-glass)'
                          }}
                        >
                          <option value="">Select Genre</option>
                          {edmGenres.map(genre => (
                            <option key={genre.name} value={genre.name}>
                              {genre.emoji} {genre.name}
                            </option>
                          ))}
                        </select>
                        
                        <select
                          value={manualTrack.mood?.name || ''}
                          onChange={(e) => setManualTrack({ 
                            ...manualTrack, 
                            mood: moods.find(m => m.name === e.target.value) 
                          })}
                          className="glass"
                          style={{
                            padding: '12px',
                            fontSize: '14px',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius-sm)',
                            color: 'var(--text-primary)',
                            background: 'var(--bg-glass)'
                          }}
                        >
                          <option value="">Select Mood</option>
                          {moods.map(mood => (
                            <option key={mood.name} value={mood.name}>
                              {mood.emoji} {mood.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      
                      <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={addManualTrack}
                          style={{
                            flex: 1,
                            padding: '12px',
                            background: 'var(--primary)',
                            border: 'none',
                            borderRadius: 'var(--radius-md)',
                            color: 'white',
                            cursor: 'pointer',
                            fontWeight: '600'
                          }}
                        >
                          Add Track
                        </motion.button>
                        
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setShowManualAdd(false)}
                          style={{
                            flex: 1,
                            padding: '12px',
                            background: 'transparent',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius-md)',
                            color: 'var(--text-secondary)',
                            cursor: 'pointer',
                            fontWeight: '600'
                          }}
                        >
                          Cancel
                        </motion.button>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
                {/* LIBRARY VIEW */}
{currentView === 'library' && (
  <motion.div
    key="library"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
      <h1 style={{ fontSize: '48px', fontWeight: '800', color: 'var(--text-primary)' }}>
        Your Library
      </h1>
      
      {/* Export/Import Buttons */}
      <div style={{ display: 'flex', gap: '12px' }}>
        <input
          type="file"
          accept=".json"
          onChange={importLibrary}
          style={{ display: 'none' }}
          id="import-input"
        />
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => document.getElementById('import-input').click()}
          style={{
            padding: '12px 20px',
            background: 'var(--bg-glass)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--text-primary)',
            cursor: 'pointer',
            fontWeight: '600',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Upload size={18} />
          Import
        </motion.button>
        
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={exportLibrary}
          disabled={library.length === 0}
          style={{
            padding: '12px 20px',
            background: 'var(--primary)',
            border: 'none',
            borderRadius: 'var(--radius-md)',
            color: 'white',
            cursor: library.length > 0 ? 'pointer' : 'not-allowed',
            fontWeight: '600',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            opacity: library.length > 0 ? 1 : 0.5
          }}
        >
          <FileDown size={18} />
          Export
        </motion.button>
      </div>
    </div>
    
    {library.length === 0 ? (
      <div style={{ textAlign: 'center', padding: '80px 40px' }}>
        <Library size={64} style={{ color: 'var(--text-muted)', marginBottom: '16px' }} />
        <div style={{ fontSize: '24px', fontWeight: '600', marginBottom: '8px', color: 'var(--text-primary)' }}>
          Your library is empty
        </div>
        <div style={{ fontSize: '16px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
          Search for songs or add tracks manually to get started
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setCurrentView('search')}
          style={{
            padding: '14px 28px',
            background: 'var(--primary)',
            border: 'none',
            borderRadius: 'var(--radius-md)',
            color: 'white',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '16px'
          }}
        >
          Get Started
        </motion.button>
      </div>
    ) : (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {library.map(track => (
          <motion.div
            key={track.id}
            whileHover={{ x: 4 }}
            className="glass"
            style={{
              padding: '16px',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              gap: '16px'
            }}
          >
            {/* Album Art */}
            {track.albumArt ? (
              <img
                src={track.albumArt}
                alt={track.name}
                style={{
                  width: '60px',
                  height: '60px',
                  borderRadius: 'var(--radius-sm)',
                  flexShrink: 0
                }}
              />
            ) : (
              <div style={{
                width: '60px',
                height: '60px',
                borderRadius: 'var(--radius-sm)',
                flexShrink: 0,
                background: 'var(--bg-glass)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Music size={24} style={{ color: 'var(--text-muted)' }} />
              </div>
            )}
            
            {/* Track Info */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                fontSize: '16px',
                fontWeight: '600',
                marginBottom: '4px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}>
                {track.name}
              </div>
              <div style={{
                fontSize: '14px',
                color: 'var(--text-secondary)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}>
                {track.artist}
              </div>
            </div>
            
            {/* Genre */}
            {track.genre && (
              <div style={{
                padding: '4px 12px',
                background: `${track.genre.color}20`,
                color: track.genre.color,
                borderRadius: 'var(--radius-sm)',
                fontSize: '12px',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}>
                {track.genre.emoji} {track.genre.name}
              </div>
            )}
            
            {/* Mood */}
            {track.mood && (
              <div style={{
                padding: '4px 12px',
                background: `${track.mood.color}20`,
                color: track.mood.color,
                borderRadius: 'var(--radius-sm)',
                fontSize: '12px',
                fontWeight: '600'
              }}>
                {track.mood.emoji} {track.mood.name}
              </div>
            )}
            
            {/* BPM */}
            {track.bpm && (
              <div style={{
                fontSize: '14px',
                color: 'var(--text-secondary)',
                fontWeight: '600'
              }}>
                {track.bpm} BPM
              </div>
            )}
            
            {/* Rating */}
            <div style={{ display: 'flex', gap: '2px' }}>
              {[1, 2, 3, 4, 5].map(star => (
                <motion.button
                  key={star}
                  whileHover={{ scale: 1.2 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => updateTrack(track.id, { rating: star })}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '2px'
                  }}
                >
                  <span style={{
                    fontSize: '16px',
                    opacity: star <= track.rating ? 1 : 0.3
                  }}>
                    ▲
                  </span>
                </motion.button>
              ))}
            </div>
            
            {/* Actions */}
            <div style={{ display: 'flex', gap: '8px' }}>
              {track.previewUrl && (
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => playPreview(track)}
                  style={{
                    padding: '8px',
                    background: 'var(--bg-glass)',
                    border: 'none',
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--text-primary)',
                    cursor: 'pointer'
                  }}
                >
                  {currentlyPlaying?.id === track.id && isPlaying ? (
                    <Pause size={16} />
                  ) : (
                    <Play size={16} />
                  )}
                </motion.button>
              )}
              
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => removeFromLibrary(track.id)}
                style={{
                  padding: '8px',
                  background: 'var(--bg-glass)',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--accent)',
                  cursor: 'pointer'
                }}
              >
                <Trash2 size={16} />
              </motion.button>
              
              {track.spotifyUrl && (
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => window.open(track.spotifyUrl, '_blank')}
                  style={{
                    padding: '8px',
                    background: 'var(--bg-glass)',
                    border: 'none',
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--text-primary)',
                    cursor: 'pointer'
                  }}
                >
                  <ExternalLink size={16} />
                </motion.button>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    )}
  </motion.div>
)}

{/* IDENTIFY VIEW */}
{currentView === 'identify' && (
  <motion.div
    key="identify"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
  >
    <h1 style={{ fontSize: '48px', fontWeight: '800', marginBottom: '8px', color: 'var(--text-primary)' }}>
      Identify Song 🎤
    </h1>
    <p style={{ color: 'var(--text-secondary)', fontSize: '18px', marginBottom: '40px' }}>
      Shazam-like song recognition powered by AudD
    </p>
    
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '32px',
      padding: '40px'
    }}>
      {/* Identify Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={identifySong}
        disabled={isListening}
        className="glass"
        style={{
          width: '200px',
          height: '200px',
          borderRadius: '50%',
          border: 'none',
          background: isListening 
            ? 'linear-gradient(135deg, var(--accent), var(--primary))'
            : 'linear-gradient(135deg, var(--primary), var(--secondary))',
          color: 'white',
          cursor: isListening ? 'not-allowed' : 'pointer',
          fontSize: '18px',
          fontWeight: '600',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 20px 60px rgba(107, 70, 193, 0.4)'
        }}
      >
        <Mic size={48} />
        {isListening ? 'Listening...' : 'Hold to Identify'}
        
        {/* Progress Ring */}
        {isListening && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            style={{
              position: 'absolute',
              inset: '-10px',
              border: '4px solid rgba(255, 255, 255, 0.3)',
              borderTop: '4px solid white',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}
          />
        )}
      </motion.button>
      
      {isListening && (
        <div style={{ fontSize: '16px', color: 'var(--text-secondary)' }}>
          {identifyProgress}% complete...
        </div>
      )}
      
      {/* Identified Song Result */}
      <AnimatePresence>
        {identifiedSong && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="glass"
            style={{
              padding: '24px',
              borderRadius: 'var(--radius-lg)',
              maxWidth: '500px',
              width: '100%'
            }}
          >
            <div style={{ fontSize: '20px', fontWeight: '700', marginBottom: '16px', color: 'var(--secondary)' }}>
              Song Identified! 🎉
            </div>
            
            {identifiedSong.albumArt && (
              <img
                src={identifiedSong.albumArt}
                alt={identifiedSong.title}
                style={{
                  width: '100%',
                  aspectRatio: '1',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: '16px'
                }}
              />
            )}
            
            <div style={{ fontSize: '24px', fontWeight: '700', marginBottom: '8px' }}>
              {identifiedSong.title}
            </div>
            <div style={{ fontSize: '18px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              {identifiedSong.artist}
            </div>
            
            {identifiedSong.spotifyId && spotifyToken && spotifyToken !== 'demo' && (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  // Fetch from Spotify and add to library
                  fetch(`https://api.spotify.com/v1/tracks/${identifiedSong.spotifyId}`, {
                    headers: { 'Authorization': `Bearer ${spotifyToken}` }
                  })
                    .then(res => res.json())
                    .then(track => {
                      // Fetch audio features
                      return fetch(`https://api.spotify.com/v1/audio-features/${track.id}`, {
                        headers: { 'Authorization': `Bearer ${spotifyToken}` }
                      })
                        .then(res => res.json())
                        .then(features => {
                          addToLibrary({ ...track, audioFeatures: features })
                          setIdentifiedSong(null)
                          setCurrentView('library')
                        })
                    })
                }}
                style={{
                  width: '100%',
                  padding: '14px',
                  background: 'var(--primary)',
                  border: 'none',
                  borderRadius: 'var(--radius-md)',
                  color: 'white',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                <Plus size={18} />
                Add to Library
              </motion.button>
            )}
            
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setIdentifiedSong(null)}
              style={{
                width: '100%',
                padding: '14px',
                marginTop: '8px',
                background: 'transparent',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '14px'
              }}
            >
              Close
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    
    {/* History */}
    {identifyHistory.length > 0 && (
      <div style={{ marginTop: '40px' }}>
        <h2 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '16px', color: 'var(--text-primary)' }}>
          Recently Identified
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {identifyHistory.slice(0, 10).map((song, index) => (
            <div
              key={index}
              className="glass"
              style={{
                padding: '16px',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                alignItems: 'center',
                gap: '16px'
              }}
            >
              <Clock size={16} style={{ color: 'var(--text-secondary)' }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: '600' }}>{song.title}</div>
                <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                  {song.artist}
                </div>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                {new Date(song.timestamp).toLocaleTimeString()}
              </div>
            </div>
          ))}
        </div>
      </div>
    )}
  </motion.div>
)}

{/* AI TOOLS VIEW */}
{currentView === 'ai' && (
  <motion.div
    key="ai"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
  >
    <h1 style={{ fontSize: '48px', fontWeight: '800', marginBottom: '8px', color: 'var(--text-primary)' }}>
      AI Tools 🤖
    </h1>
    <p style={{ color: 'var(--text-secondary)', fontSize: '18px', marginBottom: '40px' }}>
      Let AI help you organize and discover music
    </p>
    
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
      gap: '24px'
    }}>
      {/* AI Set Builder */}
      <motion.div
        whileHover={{ scale: 1.02 }}
        className="glass"
        style={{
          padding: '32px',
          borderRadius: 'var(--radius-lg)',
          background: 'linear-gradient(135deg, rgba(107, 70, 193, 0.1), rgba(0, 212, 255, 0.1))'
        }}
      >
        <Sparkles size={32} style={{ color: 'var(--primary)', marginBottom: '16px' }} />
        <h3 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '12px', color: 'var(--text-primary)' }}>
          AI Set Builder
        </h3>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
          Generate a perfect DJ set with harmonic mixing and energy flow
        </p>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={generateAISet}
          disabled={library.length < 10 || aiGenerating}
          style={{
            width: '100%',
            padding: '14px',
            background: 'var(--primary)',
            border: 'none',
            borderRadius: 'var(--radius-md)',
            color: 'white',
            cursor: library.length >= 10 && !aiGenerating ? 'pointer' : 'not-allowed',
            fontWeight: '600',
            opacity: library.length >= 10 && !aiGenerating ? 1 : 0.5
          }}
        >
          {aiGenerating ? 'Generating...' : 'Generate Set'}
        </motion.button>
        {library.length < 10 && (
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '12px' }}>
            Add at least 10 tracks to your library
          </div>
        )}
      </motion.div>
      
      {/* Mood Analytics */}
      <motion.div
        whileHover={{ scale: 1.02 }}
        className="glass"
        style={{
          padding: '32px',
          borderRadius: 'var(--radius-lg)',
          background: 'linear-gradient(135deg, rgba(255, 0, 110, 0.1), rgba(107, 70, 193, 0.1))'
        }}
      >
        <TrendingUp size={32} style={{ color: 'var(--accent)', marginBottom: '16px' }} />
        <h3 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '12px', color: 'var(--text-primary)' }}>
          Mood Analytics
        </h3>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
          AI-powered mood detection for all your tracks
        </p>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setCurrentView('insights')}
          style={{
            width: '100%',
            padding: '14px',
            background: 'var(--accent)',
            border: 'none',
            borderRadius: 'var(--radius-md)',
            color: 'white',
            cursor: 'pointer',
            fontWeight: '600'
          }}
        >
          View Analytics
        </motion.button>
        <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '12px' }}>
          {library.length} tracks analyzed
        </div>
      </motion.div>
      
      {/* Genre Distribution */}
      <motion.div
        whileHover={{ scale: 1.02 }}
        className="glass"
        style={{
          padding: '32px',
          borderRadius: 'var(--radius-lg)',
          background: 'linear-gradient(135deg, rgba(0, 212, 255, 0.1), rgba(107, 70, 193, 0.1))'
        }}
      >
        <Brain size={32} style={{ color: 'var(--secondary)', marginBottom: '16px' }} />
        <h3 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '12px', color: 'var(--text-primary)' }}>
          Genre Distribution
        </h3>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
          Discover your music taste and genre preferences
        </p>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setCurrentView('insights')}
          style={{
            width: '100%',
            padding: '14px',
            background: 'var(--secondary)',
            border: 'none',
            borderRadius: 'var(--radius-md)',
            color: 'white',
            cursor: 'pointer',
            fontWeight: '600'
          }}
        >
          View Insights
        </motion.button>
      </motion.div>
    </div>
  </motion.div>
)}

{/* AI SET VIEW */}
{currentView === 'ai-set' && aiSetlist && (
  <motion.div
    key="ai-set"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
      <div>
        <h1 style={{ fontSize: '48px', fontWeight: '800', marginBottom: '8px', color: 'var(--text-primary)' }}>
          AI Generated Set ✨
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '18px' }}>
          {aiSetlist.length} tracks • {Math.round(aiSetlist.reduce((sum, t) => sum + (t.duration || 0), 0) / 60000)} minutes
        </p>
      </div>
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setCurrentView('ai')}
        style={{
          padding: '12px 24px',
          background: 'var(--bg-glass)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)',
          color: 'var(--text-primary)',
          cursor: 'pointer',
          fontWeight: '600'
        }}
      >
        ← Back to AI Tools
      </motion.button>
    </div>
    
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {aiSetlist.map((track, index) => (
        <motion.div
          key={track.id}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.05 }}
          className="glass"
          style={{
            padding: '16px',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            gap: '16px'
          }}
        >
          {/* Track Number */}
          <div style={{
            width: '32px',
            height: '32px',
            background: 'var(--primary)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: '700',
            fontSize: '14px',
            flexShrink: 0
          }}>
            {index + 1}
          </div>
          
          {/* Album Art */}
          {track.albumArt ? (
            <img
              src={track.albumArt}
              alt={track.name}
              style={{
                width: '60px',
                height: '60px',
                borderRadius: 'var(--radius-sm)',
                flexShrink: 0
              }}
            />
          ) : (
            <div style={{
              width: '60px',
              height: '60px',
              borderRadius: 'var(--radius-sm)',
              flexShrink: 0,
              background: 'var(--bg-glass)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Music size={24} style={{ color: 'var(--text-muted)' }} />
            </div>
          )}
          
          {/* Track Info */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: '16px',
              fontWeight: '600',
              marginBottom: '4px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}>
              {track.name}
            </div>
            <div style={{
              fontSize: '14px',
              color: 'var(--text-secondary)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}>
              {track.artist}
            </div>
          </div>
          
          {/* Energy Indicator */}
          {track.energy !== null && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Zap size={16} style={{ color: track.energy > 0.7 ? 'var(--accent)' : 'var(--text-secondary)' }} />
              <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                {Math.round(track.energy * 100)}%
              </div>
            </div>
          )}
          
          {/* BPM */}
          {track.bpm && (
            <div style={{
              fontSize: '14px',
              color: 'var(--text-secondary)',
              fontWeight: '600'
            }}>
              {track.bpm} BPM
            </div>
          )}
          
          {/* Play Button */}
          {track.previewUrl && (
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => playPreview(track)}
              style={{
                padding: '8px',
                background: 'var(--primary)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                color: 'white',
                cursor: 'pointer'
              }}
            >
              {currentlyPlaying?.id === track.id && isPlaying ? (
                <Pause size={16} />
              ) : (
                <Play size={16} />
              )}
            </motion.button>
          )}
        </motion.div>
      ))}
    </div>
  </motion.div>
)}

{/* INSIGHTS VIEW */}
{currentView === 'insights' && (
  <motion.div
    key="insights"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
  >
    <h1 style={{ fontSize: '48px', fontWeight: '800', marginBottom: '8px', color: 'var(--text-primary)' }}>
      Library Insights 📊
    </h1>
    <p style={{ color: 'var(--text-secondary)', fontSize: '18px', marginBottom: '40px' }}>
      Analytics and statistics about your music collection
    </p>
    
    {stats ? (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* Overview Stats */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px'
        }}>
          <div className="glass" style={{ padding: '24px', borderRadius: 'var(--radius-lg)' }}>
            <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
              Total Tracks
            </div>
            <div style={{ fontSize: '36px', fontWeight: '700' }}>
              {stats.totalTracks}
            </div>
          </div>
          
          <div className="glass" style={{ padding: '24px', borderRadius: 'var(--radius-lg)' }}>
            <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
              Average BPM
            </div>
            <div style={{ fontSize: '36px', fontWeight: '700' }}>
              {stats.avgBpm}
            </div>
          </div>
          
          <div className="glass" style={{ padding: '24px', borderRadius: 'var(--radius-lg)' }}>
            <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
              Average Energy
            </div>
            <div style={{ fontSize: '36px', fontWeight: '700' }}>
              {stats.avgEnergy}%
            </div>
          </div>
          
          <div className="glass" style={{ padding: '24px', borderRadius: 'var(--radius-lg)' }}>
            <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
              Top Genre
            </div>
            <div style={{ fontSize: '36px', fontWeight: '700' }}>
              {stats.topGenre}
            </div>
          </div>
        </div>
        
        {/* Mood Distribution */}
        <div className="glass" style={{ padding: '32px', borderRadius: 'var(--radius-lg)' }}>
          <h3 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '24px', color: 'var(--text-primary)' }}>
            Mood Distribution
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {Object.entries(stats.moodCounts).map(([mood, count]) => {
              const moodData = moods.find(m => m.name === mood)
              const percentage = (count / stats.totalTracks) * 100
              
              return (
                <div key={mood}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {moodData && <span>{moodData.emoji}</span>}
                      <span style={{ fontWeight: '600' }}>{mood}</span>
                    </div>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {count} tracks ({percentage.toFixed(0)}%)
                    </span>
                  </div>
                  <div style={{
                    height: '8px',
                    background: 'var(--bg-glass)',
                    borderRadius: '4px',
                    overflow: 'hidden'
                  }}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ duration: 1, ease: 'easeOut' }}
                      style={{
                        height: '100%',
                        background: moodData?.color || 'var(--primary)',
                        borderRadius: '4px'
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        
        {/* Genre Distribution */}
        <div className="glass" style={{ padding: '32px', borderRadius: 'var(--radius-lg)' }}>
          <h3 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '24px', color: 'var(--text-primary)' }}>
            Genre Distribution
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {Object.entries(stats.genreCounts).map(([genre, count]) => {
              const genreData = edmGenres.find(g => g.name === genre)
              const percentage = (count / stats.totalTracks) * 100
              
              return (
                <div key={genre}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {genreData && <span>{genreData.emoji}</span>}
                      <span style={{ fontWeight: '600' }}>{genre}</span>
                    </div>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {count} tracks ({percentage.toFixed(0)}%)
                    </span>
                  </div>
                  <div style={{
                    height: '8px',
                    background: 'var(--bg-glass)',
                    borderRadius: '4px',
                    overflow: 'hidden'
                  }}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ duration: 1, ease: 'easeOut' }}
                      style={{
                        height: '100%',
                        background: genreData?.color || 'var(--secondary)',
                        borderRadius: '4px'
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        
        {/* AI Summary */}
        <div className="glass" style={{
          padding: '32px',
          borderRadius: 'var(--radius-lg)',
          background: 'linear-gradient(135deg, rgba(107, 70, 193, 0.1), rgba(0, 212, 255, 0.1))'
        }}>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
            <Brain size={32} style={{ color: 'var(--primary)', flexShrink: 0 }} />
            <div>
              <h3 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '12px', color: 'var(--text-primary)' }}>
                AI Library Summary
              </h3>
              <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                Your library contains <strong>{stats.totalTracks} tracks</strong> with an average tempo of <strong>{stats.avgBpm} BPM</strong>.
                The overall energy level is <strong>{stats.avgEnergy}%</strong>, indicating a {stats.avgEnergy > 70 ? 'high-energy' : stats.avgEnergy > 40 ? 'balanced' : 'chill'} collection.
                Your most common mood is <strong>{stats.topMood}</strong> and your top genre is <strong>{stats.topGenre}</strong>, which defines your musical taste as {stats.topMood === 'Euphoric' ? 'uplifting and positive' : stats.topMood === 'Energetic' ? 'dynamic and powerful' : stats.topMood === 'Chill' ? 'relaxed and mellow' : 'diverse and eclectic'}.
              </p>
            </div>
          </div>
        </div>
      </div>
    ) : (
      <div style={{ textAlign: 'center', padding: '80px 40px' }}>
        <BarChart3 size={64} style={{ color: 'var(--text-muted)', marginBottom: '16px' }} />
        <div style={{ fontSize: '24px', fontWeight: '600', marginBottom: '8px', color: 'var(--text-primary)' }}>
          No insights yet
        </div>
        <div style={{ fontSize: '16px', color: 'var(--text-secondary)' }}>
          Add tracks to your library to see analytics
        </div>
      </div>
    )}
  </motion.div>
)}

{/* PLAYLISTS VIEW */}
{currentView === 'playlists' && (
  <motion.div
    key="playlists"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
  >
    <h1 style={{ fontSize: '48px', fontWeight: '800', marginBottom: '8px', color: 'var(--text-primary)' }}>
      Playlists
    </h1>
    <p style={{ color: 'var(--text-secondary)', fontSize: '18px', marginBottom: '40px' }}>
      Organize your tracks into custom playlists
    </p>
    
    <div style={{ textAlign: 'center', padding: '80px 40px' }}>
      <ListMusic size={64} style={{ color: 'var(--text-muted)', marginBottom: '16px' }} />
      <div style={{ fontSize: '24px', fontWeight: '600', marginBottom: '8px', color: 'var(--text-primary)' }}>
        Coming Soon
      </div>
      <div style={{ fontSize: '16px', color: 'var(--text-secondary)' }}>
        Playlist management will be available in the next update
      </div>
    </div>
  </motion.div>
)}
              </AnimatePresence>
              
              {/* Search Results */}
              {isSearching ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                  <div style={{ fontSize: '18px', color: 'var(--text-secondary)' }}>
                    Searching...
                  </div>
                </div>
              ) : searchResults.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {searchResults.map(track => {
                    const mood = detectMood(track.audioFeatures)
                    const genre = detectGenre(track)
                    const isInLibrary = library.some(t => t.id === track.id)
                    
                    return (
                      <motion.div
                        key={track.id}
                        whileHover={{ x: 4 }}
                        className="glass"
                        style={{
                          padding: '16px',
                          borderRadius: 'var(--radius-md)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '16px'
                        }}
                      >
                        {/* Album Art */}
                        <img
                          src={track.album.images[0]?.url}
                          alt={track.name}
                          style={{
                            width: '60px',
                            height: '60px',
                            borderRadius: 'var(--radius-sm)',
                            flexShrink: 0
                          }}
                        />
                        
                        {/* Track Info */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{
                            fontSize: '16px',
                            fontWeight: '600',
                            marginBottom: '4px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}>
                            {track.name}
                          </div>
                          <div style={{
                            fontSize: '14px',
                            color: 'var(--text-secondary)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}>
                            {track.artists[0].name}
                          </div>
                        </div>
                        
                        {/* Genre Badge */}
                        {genre && (
                          <div style={{
                            padding: '4px 12px',
                            background: `${genre.color}20`,
                            color: genre.color,
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '12px',
                            fontWeight: '600',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}>
                            {genre.emoji} {genre.name}
                          </div>
                        )}
                        
                        {/* Mood Badge */}
                        {mood && (
                          <div style={{
                            padding: '4px 12px',
                            background: `${mood.color}20`,
                            color: mood.color,
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '12px',
                            fontWeight: '600',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}>
                            {mood.emoji} {mood.name}
                          </div>
                        )}
                        
                        {/* BPM */}
                        {track.audioFeatures?.tempo && (
                          <div style={{
                            fontSize: '14px',
                            color: 'var(--text-secondary)',
                            fontWeight: '600'
                          }}>
                            {Math.round(track.audioFeatures.tempo)} BPM
                          </div>
                        )}
                        
                        {/* Duration */}
                        <div style={{
                          fontSize: '14px',
                          color: 'var(--text-secondary)'
                        }}>
                          {formatDuration(track.duration_ms)}
                        </div>
                        
                        {/* Actions */}
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => playPreview(track)}
                            disabled={!track.preview_url}
                            style={{
                              padding: '8px',
                              background: 'var(--bg-glass)',
                              border: 'none',
                              borderRadius: 'var(--radius-sm)',
                              color: 'var(--text-primary)',
                              cursor: track.preview_url ? 'pointer' : 'not-allowed',
                              opacity: track.preview_url ? 1 : 0.3
                            }}
                          >
                            {currentlyPlaying?.id === track.id && isPlaying ? (
                              <Pause size={16} />
                            ) : (
                              <Play size={16} />
                            )}
                          </motion.button>
                          
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => isInLibrary ? removeFromLibrary(track.id) : addToLibrary(track)}
                            style={{
                              padding: '8px 16px',
                              background: isInLibrary ? 'var(--accent)' : 'var(--primary)',
                              border: 'none',
                              borderRadius: 'var(--radius-sm)',
                              color: 'white',
                              cursor: 'pointer',
                              fontWeight: '600',
                              fontSize: '14px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px'
                            }}
                          >
                            {isInLibrary ? (
                              <>
                                <Heart size={14} fill="currentColor" />
                                In Library
                              </>
                            ) : (
                              <>
                                <Plus size={14} />
                                Add
                              </>
                            )}
                          </motion.button>
                        </div>
                      </motion.div>
                    )
                  })}
                </div>
              ) : searchQuery ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                  <div style={{ fontSize: '18px', color: 'var(--text-secondary)' }}>
                    No results found. Try a different search.
                  </div>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                  <Search size={48} style={{ color: 'var(--text-muted)', marginBottom: '16px' }} />
                  <div style={{ fontSize: '18px', color: 'var(--text-secondary)' }}>
                    Search for songs, artists, or albums to get started
                  </div>
                </div>
              )}
            </motion.div>
          )}
          
          {/* The rest of the views continue... I'll include them all in the artifact */}
        </AnimatePresence>
      </div>
      
      {/* Now Playing Bar */}
      <AnimatePresence>
        {currentlyPlaying && isPlaying && (
          <motion.div
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            className="glass"
            style={{
              position: 'fixed',
              bottom: '20px',
              left: '50%',
              transform: 'translateX(-50%)',
              padding: '16px 24px',
              borderRadius: 'var(--radius-lg)',
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              minWidth: '400px',
              maxWidth: '600px',
              boxShadow: '0 10px 40px rgba(0, 0, 0, 0.3)'
            }}
          >
            {currentlyPlaying.albumArt ? (
              <img
                src={currentlyPlaying.albumArt}
                alt={currentlyPlaying.name}
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: 'var(--radius-sm)'
                }}
              />
            ) : (
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-glass)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Music size={24} style={{ color: 'var(--text-muted)' }} />
              </div>
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                fontSize: '14px',
                fontWeight: '600',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}>
                {currentlyPlaying.name}
              </div>
              <div style={{
                fontSize: '12px',
                color: 'var(--text-secondary)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}>
                {currentlyPlaying.artist}
              </div>
            </div>
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => {
                audioRef.current?.pause()
                setIsPlaying(false)
                setCurrentlyPlaying(null)
              }}
              style={{
                padding: '8px',
                background: 'var(--bg-glass)',
                border: 'none',
                borderRadius: '50%',
                color: 'var(--text-primary)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <X size={16} />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// Add keyframe animation for spinning
const style = document.createElement('style')
style.innerHTML = `
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
`
document.head.appendChild(style)

export default App