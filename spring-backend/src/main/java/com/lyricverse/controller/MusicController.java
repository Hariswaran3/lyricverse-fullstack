package com.lyricverse.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.lyricverse.model.*;
import com.lyricverse.repository.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.*;

@RestController
@RequestMapping("/api")
public class MusicController {

    private final SongRepository songRepository;
    private final ArtistRepository artistRepository;
    private final AlbumRepository albumRepository;
    private final UserRepository userRepository;
    private final FavoriteRepository favoriteRepository;
    private final PlaylistRepository playlistRepository;
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public MusicController(SongRepository songRepository, ArtistRepository artistRepository,
                           AlbumRepository albumRepository, UserRepository userRepository,
                           FavoriteRepository favoriteRepository, PlaylistRepository playlistRepository,
                           RestTemplate restTemplate) {
        this.songRepository = songRepository;
        this.artistRepository = artistRepository;
        this.albumRepository = albumRepository;
        this.userRepository = userRepository;
        this.favoriteRepository = favoriteRepository;
        this.playlistRepository = playlistRepository;
        this.restTemplate = restTemplate;
    }

    @GetMapping("/songs")
    public List getAllSongs(@RequestParam(required = false) String q) {
        if (q != null && !q.isBlank()) {
            return songRepository.findByTitleContainingIgnoreCase(q);
        }
        return songRepository.findAll();
    }

    @PostMapping("/songs")
    public Song createSong(@RequestBody Song song) {
        return songRepository.save(song);
    }

    @GetMapping("/discover")
    public List discoverOnlineSongs(@RequestParam String q) {
        List results = new ArrayList();
        String encoded = URLEncoder.encode(q, StandardCharsets.UTF_8);

        // 1. Try full-length song audio API (JioSaavn mirror)
        try {
            String saavnUrl = "https://saavn.dev/api/search/songs?query=" + encoded + "&limit=6";
            String rawSaavn = restTemplate.getForObject(saavnUrl, String.class);
            JsonNode root = objectMapper.readTree(rawSaavn);
            JsonNode items = root.path("data").path("results");

            if (items.isArray() && !items.isEmpty()) {
                for (JsonNode item : items) {
                    String title = item.path("name").asText("").replace("&quot;", "\"");
                    String artist = item.path("artists").path("primary").isArray() && !item.path("artists").path("primary").isEmpty()
                            ? item.path("artists").path("primary").get(0).path("name").asText("")
                            : "Unknown Artist";
                    String coverUrl = "";
                    JsonNode images = item.path("image");
                    if (images.isArray() && !images.isEmpty()) {
                        coverUrl = images.get(images.size() - 1).path("url").asText("");
                    }
                    String fullAudioUrl = "";
                    JsonNode downloads = item.path("downloadUrl");
                    if (downloads.isArray() && !downloads.isEmpty()) {
                        fullAudioUrl = downloads.get(downloads.size() - 1).path("url").asText("");
                    }

                    String lyrics = fetchLyricsFromLrcLib(title, artist);

                    Map track = new LinkedHashMap();
                    track.put("title", title);
                    track.put("artistName", artist);
                    track.put("audioUrl", fullAudioUrl);
                    track.put("coverUrl", coverUrl);
                    track.put("language", item.path("language").asText("Auto"));
                    track.put("lyrics", lyrics);
                    results.add(track);
                }
                if (!results.isEmpty()) return results;
            }
        } catch (Exception e) {
            System.err.println("Saavn fallback to iTunes: " + e.getMessage());
        }

        // 2. Fallback to iTunes Search API + LRCLIB Lyrics
        try {
            String itunesUrl = "https://itunes.apple.com/search?term=" + encoded + "&entity=song&limit=6";
            String rawJson = restTemplate.getForObject(itunesUrl, String.class);
            JsonNode root = objectMapper.readTree(rawJson);
            JsonNode items = root.path("results");

            for (JsonNode item : items) {
                String title = item.path("trackName").asText("");
                String artist = item.path("artistName").asText("");
                String previewUrl = item.path("previewUrl").asText("");
                String coverUrl = item.path("artworkUrl100").asText("").replace("100x100bb", "300x300bb");

                String lyrics = fetchLyricsFromLrcLib(title, artist);

                Map track = new LinkedHashMap();
                track.put("title", title);
                track.put("artistName", artist);
                track.put("audioUrl", previewUrl);
                track.put("coverUrl", coverUrl);
                track.put("language", "Auto");
                track.put("lyrics", lyrics);
                results.add(track);
            }
        } catch (Exception e) {
            System.err.println("Discover API error: " + e.getMessage());
        }
        return results;
    }

    private String fetchLyricsFromLrcLib(String title, String artist) {
        try {
            String q = URLEncoder.encode(title + " " + artist, StandardCharsets.UTF_8);
            String lrcUrl = "https://lrclib.net/api/search?q=" + q;
            String raw = restTemplate.getForObject(lrcUrl, String.class);
            JsonNode arr = objectMapper.readTree(raw);
            if (arr.isArray() && !arr.isEmpty()) {
                for (JsonNode node : arr) {
                    String plain = node.path("plainLyrics").asText("");
                    if (!plain.isBlank()) {
                        return plain;
                    }
                }
            }
        } catch (Exception ignored) {}
        return "Lyrics not on LRCLIB — click Vocal Coach or Tamil Vocalist to learn & sing!";
    }

    @GetMapping("/artists")
    public List getAllArtists() { return artistRepository.findAll(); }

    @PostMapping("/artists")
    public Artist createArtist(@RequestBody Artist artist) { return artistRepository.save(artist); }

    @GetMapping("/albums")
    public List getAllAlbums() { return albumRepository.findAll(); }

    @PostMapping("/albums")
    public Album createAlbum(@RequestBody Album album) { return albumRepository.save(album); }

    @GetMapping("/users")
    public List getAllUsers() { return userRepository.findAll(); }

    @PostMapping("/users")
    public User createUser(@RequestBody User user) { return userRepository.save(user); }

    @GetMapping("/users/{userId}/favorites")
    public List getUserFavorites(@PathVariable Long userId) {
        return favoriteRepository.findByUserId(userId);
    }

    @PostMapping("/favorites")
    public Favorite addFavorite(@RequestBody Favorite favorite) {
        return favoriteRepository.save(favorite);
    }

    @DeleteMapping("/favorites/{id}")
    public void removeFavorite(@PathVariable Long id) {
        favoriteRepository.deleteById(id);
    }

    @GetMapping("/users/{userId}/playlists")
    public List getUserPlaylists(@PathVariable Long userId) {
        return playlistRepository.findByUserId(userId);
    }

    @PostMapping("/playlists")
    public Playlist createPlaylist(@RequestBody Playlist playlist) {
        if (playlist.getUser() == null) {
            userRepository.findById(1L).ifPresent(playlist::setUser);
        }
        return playlistRepository.save(playlist);
    }

    @PostMapping("/playlists/{playlistId}/songs/{songId}")
    public Playlist addSongToPlaylist(@PathVariable Long playlistId, @PathVariable Long songId) {
        Playlist playlist = playlistRepository.findById(playlistId).orElseThrow();
        Song song = songRepository.findById(songId).orElseThrow();
        if (!playlist.getSongs().contains(song)) {
            playlist.getSongs().add(song);
        }
        return playlistRepository.save(playlist);
    }
}
