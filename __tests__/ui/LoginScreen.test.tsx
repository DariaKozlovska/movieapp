import { act, fireEvent, render } from '@testing-library/react-native';
import { router } from 'expo-router';

import LoginScreen from '@/app/login';
import { loginViewModel } from '@/viewModels/loginViewModel';
import { authViewModel } from '@/viewModels/authViewModel';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn() },
}));

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View };
});

jest.mock('@/viewModels/loginViewModel', () => ({
  loginViewModel: { login: jest.fn() },
}));

jest.mock('@/viewModels/authViewModel', () => ({
  authViewModel: { resetPassword: jest.fn() },
}));

const mockLogin = loginViewModel.login as jest.Mock;
const mockReset = authViewModel.resetPassword as jest.Mock;

const flush = () => act(async () => {});

describe('LoginScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('po poprawnym logowaniu pokazuje komunikat i po 800 ms przechodzi na ekran główny', async () => {
    mockLogin.mockResolvedValue({
      success: true,
      message: 'Zalogowano pomyślnie',
      type: 'success',
    });
    const { getByPlaceholderText, getByText } = render(<LoginScreen />);

    fireEvent.changeText(getByPlaceholderText('E-mail'), 'ola@example.com');
    fireEvent.changeText(getByPlaceholderText('Hasło'), 'haslo123');
    fireEvent.press(getByText('Zaloguj się'));
    await flush();

    expect(mockLogin).toHaveBeenCalledWith('ola@example.com', 'haslo123');
    expect(getByText('Zalogowano pomyślnie')).toBeTruthy();

    act(() => jest.advanceTimersByTime(799));
    expect(router.replace).not.toHaveBeenCalled();

    act(() => jest.advanceTimersByTime(1));
    expect(router.replace).toHaveBeenCalledWith('/(tabs)/home');
  });

  it('przy błędnych danych pokazuje komunikat błędu i zostaje na ekranie', async () => {
    mockLogin.mockResolvedValue({
      success: false,
      message: 'Niepoprawne hasło',
      type: 'error',
    });
    const { getByPlaceholderText, getByText } = render(<LoginScreen />);

    fireEvent.changeText(getByPlaceholderText('E-mail'), 'ola@example.com');
    fireEvent.changeText(getByPlaceholderText('Hasło'), 'zle');
    fireEvent.press(getByText('Zaloguj się'));
    await flush();

    expect(getByText('Niepoprawne hasło')).toBeTruthy();

    act(() => jest.advanceTimersByTime(2000));
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('„Nie pamiętasz hasła?” bez adresu pokazuje „Podaj email” i nie wysyła żądania', async () => {
    const { getByText } = render(<LoginScreen />);

    fireEvent.press(getByText('Nie pamiętasz hasła?'));
    await flush();

    expect(getByText('Podaj email')).toBeTruthy();
    expect(mockReset).not.toHaveBeenCalled();
  });

  it('„Nie pamiętasz hasła?” z adresem wysyła reset na ten adres', async () => {
    mockReset.mockResolvedValue({ message: 'Wysłano link do resetu hasła' });
    const { getByPlaceholderText, getByText } = render(<LoginScreen />);

    fireEvent.changeText(getByPlaceholderText('E-mail'), 'ola@example.com');
    fireEvent.press(getByText('Nie pamiętasz hasła?'));
    await flush();

    expect(mockReset).toHaveBeenCalledWith('ola@example.com');
    expect(getByText('Wysłano link do resetu hasła')).toBeTruthy();
  });
});