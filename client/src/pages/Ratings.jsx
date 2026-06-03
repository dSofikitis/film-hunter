import LibraryView from '../components/LibraryView.jsx';
import { api } from '../api.js';

const SORT_OPTIONS = [
  { value: 'rated_desc', label: 'Recently rated' },
  { value: 'user_desc', label: 'My rating' },
  { value: 'tmdb_desc', label: 'TMDB / IMDb rating' },
  { value: 'year_desc', label: 'Newest' },
  { value: 'year_asc', label: 'Oldest' },
  { value: 'title', label: 'Title A–Z' },
];

export default function Ratings() {
  return (
    <LibraryView
      load={api.ratings}
      sortOptions={SORT_OPTIONS}
      defaultSort="rated_desc"
      showRatingFilter
      context="ratings"
    />
  );
}
