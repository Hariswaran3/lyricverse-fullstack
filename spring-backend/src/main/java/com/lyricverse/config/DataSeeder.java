package com.lyricverse.config;

import com.lyricverse.model.*;
import com.lyricverse.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private final ArtistRepository artistRepository;
    private final AlbumRepository albumRepository;
    private final SongRepository songRepository;
    private final UserRepository userRepository;
    private final PlaylistRepository playlistRepository;

    public DataSeeder(ArtistRepository artistRepository, AlbumRepository albumRepository,
                      SongRepository songRepository, UserRepository userRepository,
                      PlaylistRepository playlistRepository) {
        this.artistRepository = artistRepository;
        this.albumRepository = albumRepository;
        this.songRepository = songRepository;
        this.userRepository = userRepository;
        this.playlistRepository = playlistRepository;
    }

    @Override
    public void run(String... args) {
        if (songRepository.count() > 0) return;

        User demoUser = new User();
        demoUser.setUsername("musiclover");
        demoUser.setEmail("demo@lyricverse.app");
        demoUser.setPassword("hashed_password");
        userRepository.save(demoUser);

        Artist artist1 = new Artist();
        artist1.setName("A. R. Rahman");
        artist1.setGenre("Film Score / World");
        artist1.setBio("Academy Award-winning Indian composer and singer.");
        artistRepository.save(artist1);

        Album album1 = new Album();
        album1.setTitle("Roja");
        album1.setReleaseYear(1992);
        album1.setArtist(artist1);
        albumRepository.save(album1);

        Song song1 = new Song();
        song1.setTitle("Chinna Chinna Aasai");
        song1.setLanguage("Tamil");
        song1.setArtist(artist1);
        song1.setAlbum(album1);
        song1.setLyrics(
            "Chinna chinna aasai siragadikkum aasai\n" +
            "Muththu muththu aasai mudinthuvitta aasai\n" +
            "Vennilavu thottu muththamida aasai\n" +
            "Ennai intha bhoomi sutrivara aasai"
        );
        songRepository.save(song1);

        Artist artist2 = new Artist();
        artist2.setName("Coldplay");
        artist2.setGenre("Alternative Rock");
        artist2.setBio("British rock band formed in London.");
        artistRepository.save(artist2);

        Album album2 = new Album();
        album2.setTitle("Parachutes");
        album2.setReleaseYear(2000);
        album2.setArtist(artist2);
        albumRepository.save(album2);

        Song song2 = new Song();
        song2.setTitle("Yellow");
        song2.setLanguage("English");
        song2.setArtist(artist2);
        song2.setAlbum(album2);
        song2.setLyrics(
            "Look at the stars\n" +
            "Look how they shine for you\n" +
            "And everything you do\n" +
            "Yeah, they were all yellow"
        );
        songRepository.save(song2);

        Playlist playlist = new Playlist();
        playlist.setName("Chill Favorites");
        playlist.setUser(demoUser);
        playlist.setSongs(List.of(song1, song2));
        playlistRepository.save(playlist);
    }
}
