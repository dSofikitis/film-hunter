import LibraryView from '../components/LibraryView.jsx';
import { api } from '../api.js';

const SORT_OPTIONS = [
  { value: 'added_desc', label: 'Recently added' },
  { value: 'tmdb_desc', label: 'TMDB / IMDb rating' },
  { value: 'year_desc', label: 'Newest' },
  { value: 'year_asc', label: 'Oldest' },
  { value: 'title', label: 'Title A-Z' },
];

export default function Watchlist() {
  return (
    <LibraryView
      load={api.watchlist}
      sortOptions={SORT_OPTIONS}
      defaultSort="added_desc"
      showRatingFilter={false}
      context="watchlist"
    />
  );
}
