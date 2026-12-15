import { Alert } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import MovieCard from '@/components/Card/MovieCard';
import { openMovieTrailer } from '@/utils/openMovieTrailer';

jest.mock('@/utils/openMovieTrailer', () => ({ openMovieTrailer: jest.fn() }));

const movie = {
  id: 1,
  title: 'Film testowy',
  overview: '',
  poster_path: '/p1.jpg',
  release_date: '2020-01-01',
  vote_average: 7,
};

describe('MovieCard', () => {
  afterEach(() => jest.restoreAllMocks());

  it('wyświetla tytuł filmu', () => {
    const { getByText } = render(<MovieCard movie={movie} />);
    expect(getByText('Film testowy')).toBeTruthy();
  });

  it('pokazuje „Brak okładki”, gdy film nie ma plakatu', () => {
    const { getByText } = render(<MovieCard movie={{ ...movie, poster_path: '' }} />);
    expect(getByText('Brak okładki')).toBeTruthy();
  });

  it('na liście polubionych pokazuje przycisk „Już obejrzałem”', () => {
    const { getByText, queryByText } = render(<MovieCard movie={movie} userRating={7.5} />);
    expect(getByText('Już obejrzałem')).toBeTruthy();
    expect(queryByText('Zobacz zwiastun')).toBeNull();
  });

  it('z showTrailerButton pokazuje „Zobacz zwiastun” zamiast „Już obejrzałem”', () => {
    const { getByText, queryByText } = render(<MovieCard movie={movie} showTrailerButton />);
    expect(getByText('Zobacz zwiastun')).toBeTruthy();
    expect(queryByText('Już obejrzałem')).toBeNull();
  });

  it('w historii pokazuje recenzję i nie pokazuje przycisków z listy polubionych', () => {
    const { getByText, queryByText } = render(
      <MovieCard movie={movie} isWatched userRating={5} userReview="Świetny film" />,
    );
    expect(getByText(/Świetny film/)).toBeTruthy();
    expect(queryByText('Już obejrzałem')).toBeNull();
    expect(queryByText('Zobacz zwiastun')).toBeNull();
  });

  it('przycisk usuwania pojawia się tylko wtedy, gdy ekran przekaże onRemove', () => {
    const without = render(<MovieCard movie={movie} />);
    expect(without.queryByTestId('remove-button')).toBeNull();

    const withRemove = render(<MovieCard movie={movie} onRemove={() => {}} />);
    expect(withRemove.getByTestId('remove-button')).toBeTruthy();
  });

  it('usunięcie wymaga potwierdzenia w oknie dialogowym', () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const onRemove = jest.fn();
    const { getByTestId } = render(<MovieCard movie={movie} onRemove={onRemove} />);

    fireEvent.press(getByTestId('remove-button'));

    expect(alertSpy).toHaveBeenCalledTimes(1);
    expect(alertSpy.mock.calls[0][0]).toBe('Usuń film');
    expect(onRemove).not.toHaveBeenCalled(); // jeszcze nie potwierdzono

    const buttons = alertSpy.mock.calls[0][2] as { text: string; onPress?: () => void }[];
    buttons.find((b) => b.text === 'Usuń')?.onPress?.();
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('przycisk edycji jest widoczny tylko dla obejrzanych filmów z onEdit', () => {
    const watched = render(<MovieCard movie={movie} isWatched onEdit={() => {}} />);
    expect(watched.getByTestId('edit-button')).toBeTruthy();

    const notWatched = render(<MovieCard movie={movie} onEdit={() => {}} />);
    expect(notWatched.queryByTestId('edit-button')).toBeNull();
  });

  it('dotknięcie „Zobacz zwiastun” otwiera zwiastun tego filmu', async () => {
    const { getByText } = render(<MovieCard movie={movie} showTrailerButton />);

    fireEvent.press(getByText('Zobacz zwiastun'));

    await waitFor(() => expect(openMovieTrailer).toHaveBeenCalledWith(movie));
  });
});