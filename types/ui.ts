export interface DisplayMovie {
  id: number;
  title: string;
  poster_path: string | null;
  release_date?: string | null;
  vote_average?: number | null;
  genre_ids?: number[];
  genreNames?: string[];
}
