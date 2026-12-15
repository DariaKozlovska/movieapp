import { fireEvent, render } from '@testing-library/react-native';
import MatchModal from '@/app/session/matchedModal';

const movie = {
  id: 1,
  title: 'Film testowy',
  overview: '',
  poster_path: '/p1.jpg',
  release_date: '2020-01-01',
  vote_average: 7,
};

const setup = (isAdmin: boolean) => {
  const handlers = {
    onContinue: jest.fn(),
    onFinish: jest.fn(),
    onLeave: jest.fn(),
  };
  const utils = render(
    <MatchModal movie={movie} isAdmin={isAdmin} {...handlers} />,
  );
  return { ...utils, ...handlers };
};

describe('MatchModal (okno dopasowania)', () => {
  it('pokazuje tytuł dopasowanego filmu', () => {
    const { getByText } = setup(true);
    expect(getByText('Film testowy')).toBeTruthy();
  });

  it('administrator widzi przyciski kontynuacji i zakończenia', () => {
    const { getByText, queryByText } = setup(true);

    expect(getByText('Kontynuuj swipowanie')).toBeTruthy();
    expect(getByText('Zakończ wybieranie')).toBeTruthy();
    expect(queryByText('Wyjdź')).toBeNull();
  });

  it('uczestnik widzi komunikat i przycisk „Wyjdź”, bez decyzji administratora', () => {
    const { getByText, queryByText } = setup(false);

    expect(getByText(/Administrator zdecyduje/)).toBeTruthy();
    expect(getByText('Wyjdź')).toBeTruthy();
    expect(queryByText('Kontynuuj swipowanie')).toBeNull();
    expect(queryByText('Zakończ wybieranie')).toBeNull();
  });

  it('przyciski wywołują odpowiednie akcje', () => {
    const admin = setup(true);
    fireEvent.press(admin.getByText('Kontynuuj swipowanie'));
    fireEvent.press(admin.getByText('Zakończ wybieranie'));
    expect(admin.onContinue).toHaveBeenCalledTimes(1);
    expect(admin.onFinish).toHaveBeenCalledTimes(1);

    const guest = setup(false);
    fireEvent.press(guest.getByText('Wyjdź'));
    expect(guest.onLeave).toHaveBeenCalledTimes(1);
  });

  it('nie wyświetla treści, gdy nie ma dopasowanego filmu', () => {
    const { queryByText } = render(
      <MatchModal
        movie={null}
        isAdmin
        onContinue={jest.fn()}
        onFinish={jest.fn()}
        onLeave={jest.fn()}
      />,
    );
    expect(queryByText('Zakończ wybieranie')).toBeNull();
  });
});