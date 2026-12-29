import {
  formatSongDate,
  formatSongDuration,
  musicArtists,
} from "./catalog";

const Spotify = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-3">Music</h1>
      <p className="text-gray-600 mb-8 max-w-2xl leading-relaxed">
        Songs I release as{" "}
        <a
          href="https://open.spotify.com/artist/6NF518CN6QD1aPh7UiZz68"
          className="text-blue-600 hover:text-blue-800 underline"
          target="_blank"
          rel="noopener noreferrer"
        >
          Moises Trejo
        </a>{" "}
        and as{" "}
        <a
          href="https://open.spotify.com/artist/1UCnQ8NE1crGwyq5GKaQ6d"
          className="text-blue-600 hover:text-blue-800 underline"
          target="_blank"
          rel="noopener noreferrer"
        >
          DJ Trejo Conejo
        </a>
        . Each title opens that song on Spotify.
      </p>

      <div className="space-y-6">
        {musicArtists.map((artist) => (
          <section
            key={artist.spotifyId}
            className="bg-white rounded-xl shadow-md p-6"
            aria-labelledby={`artist-${artist.spotifyId}`}
          >
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 mb-3">
              <h2
                id={`artist-${artist.spotifyId}`}
                className="text-2xl font-bold text-gray-800"
              >
                <a
                  href={artist.spotifyUrl}
                  className="text-blue-600 hover:text-blue-800 underline transition-colors duration-200"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {artist.name}
                </a>
              </h2>
              <p className="text-sm text-gray-500 sm:pt-2">
                {artist.songs.length} songs
              </p>
            </div>
            <p className="text-gray-600 mb-4">{artist.blurb}</p>
            <iframe
              className="w-full rounded-xl mb-5"
              style={{ height: "352px" }}
              src={artist.embedUrl}
              title={`${artist.name} on Spotify`}
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
            />
            <ol className="divide-y divide-gray-100">
              {artist.songs.map((song) => (
                <li
                  key={song.trackUrl}
                  className="py-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1"
                >
                  <a
                    href={song.trackUrl}
                    className="text-blue-600 hover:text-blue-800 underline transition-colors duration-200"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {song.title}
                    {song.explicit ? " (Explicit)" : ""}
                  </a>
                  <p className="text-sm text-gray-500 whitespace-nowrap">
                    <time dateTime={song.date}>{formatSongDate(song.date)}</time>
                    <span aria-hidden="true"> · </span>
                    {formatSongDuration(song.durationMs)}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
};

export default Spotify;
