import { fireEvent, render } from '@testing-library/react-native';
import AppButton from '@/components/Button/AppButton';

describe('AppButton', () => {
  it('wyświetla tytuł', () => {
    const { getByText } = render(
      <AppButton title="Zaloguj się" onPress={() => {}} variant="primary" />,
    );
    expect(getByText('Zaloguj się')).toBeTruthy();
  });

  it('wywołuje akcję po dotknięciu', () => {
    const onPress = jest.fn();
    const { getByText } = render(
      <AppButton title="Zaloguj się" onPress={onPress} variant="primary" />,
    );
    fireEvent.press(getByText('Zaloguj się'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});