import { signInWithEmailAndPassword } from 'firebase/auth';
import { loginViewModel } from '@/viewModels/loginViewModel';

jest.mock('firebase/auth', () => ({ signInWithEmailAndPassword: jest.fn() }));
jest.mock('@/config/firebase', () => ({ auth: {} }));

const mockSignIn = signInWithEmailAndPassword as jest.Mock;

describe('loginViewModel.login', () => {
  beforeEach(() => mockSignIn.mockReset());

  it.each([
    ['', 'haslo123'],
    ['ola@example.com', ''],
    ['', ''],
  ])('odrzuca puste dane (%s / %s) bez pytania Firebase', async (email, password) => {
    const result = await loginViewModel.login(email, password);

    expect(result).toEqual({
      success: false,
      message: 'Email i hasło są wymagane',
      type: 'error',
    });
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it('zwraca sukces przy poprawnych danych', async () => {
    mockSignIn.mockResolvedValue({});

    const result = await loginViewModel.login('ola@example.com', 'haslo123');

    expect(result).toEqual({
      success: true,
      message: 'Zalogowano pomyślnie',
      type: 'success',
    });
    expect(mockSignIn).toHaveBeenCalledWith({}, 'ola@example.com', 'haslo123');
  });

  it.each([
    ['auth/invalid-email', 'Niepoprawny email'],
    ['auth/user-not-found', 'Nie znaleziono użytkownika'],
    ['auth/wrong-password', 'Niepoprawne hasło'],
    ['auth/too-many-requests', 'Za dużo prób. Spróbuj później'],
    ['auth/inna-nieznana', 'Błąd logowania'],
  ])('błąd %s daje komunikat „%s”', async (code, message) => {
    mockSignIn.mockRejectedValue({ code });

    const result = await loginViewModel.login('ola@example.com', 'haslo123');

    expect(result).toEqual({ success: false, message, type: 'error' });
  });
});