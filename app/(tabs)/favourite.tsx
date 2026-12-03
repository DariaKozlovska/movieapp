import HelpButton from '@/components/Button/HelpButton';
import { SearchButton } from '@/components/Button/SearchButton';
import Selector from '@/components/Selectors/Selector';
import Title from '@/components/Text/title';
import { Colors } from '@/constants/colors';
import { SORT_OPTIONS } from '@/constants/sortOptions';
import { SortOption, useMovieSorting } from '@/hooks/useMovieSorting';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import Toast from 'react-native-root-toast';
import MovieCard from '../../components/Card/MovieCard';
import AddWatchedModal from '../../components/Modal/AddWatchedModal';
import { useLikedMovies } from '../../contexts/LikedMoviesContext';
import { useWatchedMovies } from '../../contexts/WatchedMoviesContext';
import { Movie } from '../../models/Movie';

const MAX_REVIEW_LENGTH = 100;

export default function LikedMoviesScreen() {
  const { likedMovies, removeLikedMovie } = useLikedMovies();
  const { addWatchedMovie } = useWatchedMovies();
  const router = useRouter();

  const [modalVisible, setModalVisible] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [rating, setRating] = useState(3);
  const [review, setReview] = useState('');

  const { sortOption, setSortOption, sortedMovies } =
    useMovieSorting(likedMovies);

  const isEmpty = likedMovies.length === 0;

  const openModal = (movie: Movie) => {
    setSelectedMovie(movie);
    setRating(3);
    setReview('');
    setModalVisible(true);
  };

  const saveWatched = () => {
    if (!selectedMovie) return;

    addWatchedMovie(selectedMovie, rating, review);
    removeLikedMovie(selectedMovie.id);
    setModalVisible(false);

    Toast.show('Film dodany do obejrzanych!', {
      duration: Toast.durations.SHORT,
      position: Toast.positions.BOTTOM,
      backgroundColor: '#2ecc71',
      textColor: '#fff',
    });
  };

  return (
    <View style={styles.container}>
      <HelpButton />
      <SearchButton />
      <Title title="Polubienia" />

      {isEmpty ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>Nie masz jeszcze polubionych filmów</Text>
        </View>
      ) : (
        <>
          <Selector<string>
            options={SORT_OPTIONS}
            selectedOption={sortOption}
            onSelectOption={(optionId) => {
              if (optionId !== null) {
                setSortOption(optionId as SortOption);
              }
            }}
            placeholder="Sortuj"
          />

          <View style={{ height: 16 }} />

          <FlatList
            data={sortedMovies}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <MovieCard
                movie={item}
                userRating={item.vote_average}
                onRemove={() => removeLikedMovie(item.id)}
                onEdit={() => openModal(item)}
                onPress={() => router.push(`/movie/${item.id}`)}
                isWatched={false}
              />
            )}
          />
        </>
      )}

      <AddWatchedModal
        visible={modalVisible}
        title={selectedMovie?.title}
        rating={rating}
        review={review}
        maxLength={MAX_REVIEW_LENGTH}
        onChangeRating={setRating}
        onChangeReview={setReview}
        onCancel={() => setModalVisible(false)}
        onSave={saveWatched}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  list: { paddingHorizontal: 16, paddingBottom: 32 },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: { color: Colors.text, fontSize: 16 },
});