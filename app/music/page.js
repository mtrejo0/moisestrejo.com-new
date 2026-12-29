import Spotify from "./Spotify";
import { musicArtists, songDurationIso } from "./catalog";
import { SITE_URL } from "../../lib/fetchP5Projects";

const PAGE_URL = `${SITE_URL}/music`;
const PAGE_TITLE = "Music by Moises Trejo and DJ Trejo Conejo";
const PAGE_DESCRIPTION =
  "Listen to songs by Moises Trejo and DJ Trejo Conejo, including bum bum, Falling, Veneno, and Discoteca. Each title links to the song on Spotify.";

export const metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    type: "website",
    siteName: "Moises Trejo",
  },
  twitter: {
    card: "summary",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
  },
};

const Page = () => {
  const songs = musicArtists.flatMap((artist) =>
    artist.songs.map((song) => ({ artist, song }))
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Music",
    url: PAGE_URL,
    description: PAGE_DESCRIPTION,
    isPartOf: {
      "@type": "WebSite",
      name: "Moises Trejo",
      url: SITE_URL,
    },
    about: musicArtists.map((artist) => ({
      "@type": "MusicGroup",
      name: artist.name,
      url: artist.spotifyUrl,
      sameAs: artist.spotifyUrl,
    })),
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: songs.length,
      itemListElement: songs.map(({ artist, song }, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "MusicRecording",
          name: song.title,
          url: song.trackUrl,
          duration: songDurationIso(song.durationMs),
          datePublished: song.date,
          byArtist: {
            "@type": "MusicGroup",
            name: artist.name,
            url: artist.spotifyUrl,
          },
        },
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Spotify />
    </>
  );
};

export default Page;
