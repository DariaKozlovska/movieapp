## Get started

WAZNE! By projekt działał nalezy wygenerować osobisty API key korzystając ze strony https://www.themoviedb.org/, 
a dalej naley umieścić kluch do pliku .env w głównym folderze projektu. EXPO_PUBLIC_TMDB_API_KEY='Twoj_API_Key'

1. Zainstaluj node.js, a po instalacji sprawdź czy działa

   ```bash
   node -v
   npm -v
   ```

2. Zainstaluj niezbędne biblioteki do obsługi projektu 

   ``` bash 
   npm install -g expo
   npm install
   npx expo install expo-router
   npx expo install react-native-root-toast
   npx expo install @react-native-async-storage/async-storage
   npm install axios
   npx expo install expo-font
   npx expo install @expo/vector-icons
   npx expo install react-native-safe-area-context
   npx pod-install
   npx expo install expo-camera react-native-svg react-native-qrcode-svg
   npx expo install expo-notifications
   npx expo install expo-device
   npx expo install expo-constants
   npx expo install jest-expo jest @types/jest --dev
   npx expo install jest-expo

   dla firebase 
   npm install firebase

   npx expo install expo-asset expo-constants
   npm i -D @types/jest
   npm install -g eas-cli
   ``` 

3. Urochom aplikacje 

   ``` bash 
   npm start 
   npx expo start --dev-client
   ```

3. By wybrać środowisko nalezy wcisnąc i dla IOS Simulatora albo a dla Android Emulatora
