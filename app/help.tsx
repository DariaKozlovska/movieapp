import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';

import { BackButton } from '@/components/Button/BackButton';

import { Colors } from '@/constants/colors';
import { Fonts } from '@/constants/fonts';
import Title from '@/components/Text/title';

type Block =
  | { type: 'p'; text: string }
  | { type: 'sub'; text: string }
  | { type: 'steps'; items: string[] }
  | { type: 'bullets'; items: string[] }
  | { type: 'faq'; q: string; a: string };

type SectionData = { title: string; blocks: Block[] };

const SECTIONS: SectionData[] = [
  {
    title: 'Czym jest Matched?',
    blocks: [
      {
        type: 'p',
        text:
          'Matched powstała dla grup, którym trudno dogadać się w wyborze filmu. Aplikacja ma dwa tryby: **wybór indywidualny**, w którym swipujesz filmy sam, oraz **wybór grupowy**, w którym cała ekipa swipuje ten sam zestaw filmów, a aplikacja pokazuje tytuł, który spodobał się wszystkim.',
      },
    ],
  },
  {
    title: 'Pierwsze kroki',
    blocks: [
      { type: 'sub', text: 'Rejestracja' },
      {
        type: 'steps',
        items: [
          'Na ekranie logowania wybierz **Zarejestruj się**.',
          'Podaj imię, adres e-mail oraz hasło i powtórz hasło.',
          'Kliknij **Zarejestruj się**. Po utworzeniu konta wrócisz do ekranu logowania.',
        ],
      },
      { type: 'sub', text: 'Logowanie' },
      {
        type: 'steps',
        items: [
          'Wpisz e-mail i hasło.',
          'Kliknij **Zaloguj się**. Błędne dane zobaczysz w komunikacie u góry ekranu, a po poprawieniu możesz spróbować ponownie.',
        ],
      },
      { type: 'sub', text: 'Nie pamiętasz hasła?' },
      {
        type: 'p',
        text:
          'Wpisz swój e-mail w polu logowania i kliknij **Nie pamiętasz hasła?**. Aplikacja wyśle wiadomość, dzięki której ustawisz nowe hasło.',
      },
    ],
  },
  {
    title: 'Nawigacja',
    blocks: [
      { type: 'p', text: 'U dołu ekranu znajdziesz pasek z pięcioma zakładkami:' },
      {
        type: 'bullets',
        items: [
          '**Swipowanie**: wybór filmów w trybie indywidualnym,',
          '**Pokoje**: wspólny wybór filmu z innymi osobami,',
          '**Polubione**: lista filmów, które polubiłeś,',
          '**Historia**: Twoje oceny i prywatne komentarze,',
          '**Ustawienia**: dane konta, polityka prywatności i powiadomienia.',
        ],
      },
    ],
  },
  {
    title: 'Wybór indywidualny',
    blocks: [
      { type: 'p', text: 'Przeglądaj filmy gestem przesunięcia karty:' },
      {
        type: 'bullets',
        items: [
          '**w prawo**: film Ci się podoba,',
          '**w lewo**: odrzucasz film.',
        ],
      },
      { type: 'sub', text: 'Rekomendacje' },
      {
        type: 'p',
        text:
          'Aplikacja uczy się Twoich upodobań. Jeśli często odrzucasz horrory, będą się pojawiać rzadziej. Jeśli częściej akceptujesz komedie, dostaniesz ich więcej. Im więcej filmów ocenisz, tym trafniejsze będą propozycje.',
      },
    ],
  },
  {
    title: 'Wybór grupowy',
    blocks: [
      {
        type: 'p',
        text:
          'Wszystkie czynności związane z grupą znajdziesz w zakładce **Pokoje**. Na górze ekranu przełączasz się między opcjami **Stwórz pokój** i **Dołącz do pokoju**.',
      },
      { type: 'sub', text: 'Dla administratora (osoba tworząca pokój)' },
      {
        type: 'steps',
        items: [
          'Wejdź w **Pokoje** i wybierz **Stwórz pokój**.',
          'Ustaw parametry sesji, w tym maksymalną liczbę uczestników (do 6 osób).',
          'Po utworzeniu pokoju zobaczysz **kod QR** oraz **6-znakowy kod dostępu**. Przekaż go znajomym.',
          'Na ekranie widzisz licznik **Uczestnicy: X z Y**, który na bieżąco pokazuje, ile osób już dołączyło.',
          'Kod jest ważny ograniczony czas. Odliczanie widać pod kodem. Minutę przed wygaśnięciem dostaniesz powiadomienie.',
          'Gdy wszyscy dołączą, kliknij **Rozpocznij**. Jeśli ktoś jeszcze nie dołączył, możesz użyć opcji **Rozpocznij mimo to**. Do startu potrzebne są co najmniej dwie osoby.',
          'Przycisk **Zacznij od początku** zamyka pokój i wraca do formularza.',
        ],
      },
      {
        type: 'p',
        text:
          'Jeśli czas minie, a sesja nie zostanie rozpoczęta, pokój zostaje zamknięty i trzeba utworzyć nowy.',
      },
      { type: 'sub', text: 'Dla uczestnika (osoba dołączająca)' },
      {
        type: 'steps',
        items: [
          'Wejdź w **Pokoje** i wybierz **Dołącz do pokoju**.',
          'Dołącz na jeden z dwóch sposobów: **zeskanuj kod QR** aparatem (kliknij ikonę aparatu i zezwól na dostęp do kamery) albo **wpisz 6-znakowe hasło dostępu**.',
          'Kliknij **Dołącz do pokoju**.',
          'Zobaczysz okno **Czekamy na wszystkich** z licznikiem czasu. Gdy administrator rozpocznie sesję, zostaniesz automatycznie przeniesiony do wyboru filmu.',
          'Jeśli się rozmyślisz, kliknij **Wyjdź**.',
        ],
      },
      { type: 'sub', text: 'Wspólne swipowanie' },
      {
        type: 'p',
        text:
          'Każdy uczestnik widzi te same filmy w tej samej kolejności i ocenia je tak jak w trybie indywidualnym: w prawo lubię, w lewo odrzucam.',
      },
      {
        type: 'p',
        text:
          'Gdy **wszyscy** uczestnicy pokoju polubią ten sam film, aplikacja wyświetli ekran **Hura!** z plakatem i tytułem.',
      },
      {
        type: 'bullets',
        items: [
          '**Administrator** decyduje, co dalej: **Kontynuuj swipowanie** (szukacie kolejnego filmu) albo **Zakończ wybieranie**.',
          '**Pozostali uczestnicy** czekają na decyzję administratora i mogą w każdej chwili kliknąć **Wyjdź**.',
        ],
      },
      { type: 'sub', text: 'Powrót do trwającej sesji' },
      {
        type: 'p',
        text:
          'Jeśli wyjdziesz z ekranu wyboru podczas trwającej sesji, w zakładce **Pokoje** zobaczysz kartę **Sesja trwa** z przyciskiem **Wróć do wyboru filmu**.',
      },
    ],
  },
  {
    title: 'Polubione filmy',
    blocks: [
      {
        type: 'p',
        text:
          'W zakładce **Polubione** znajdziesz filmy, które oznaczyłeś w prawo. To wygodna lista na wieczór, gdy nie masz pomysłu, co obejrzeć.',
      },
    ],
  },
  {
    title: 'Historia',
    blocks: [
      {
        type: 'p',
        text:
          'W zakładce **Historia** prowadzisz własny dziennik filmowy. Możesz tu **oceniać** obejrzane filmy i dodawać **prywatne komentarze**, które widzisz tylko Ty.',
      },
    ],
  },
  {
    title: 'Ustawienia',
    blocks: [
      {
        type: 'bullets',
        items: [
          '**Dane osobowe**: zmiana imienia, adresu e-mail i hasła.',
          '**Polityka prywatności**: informacje o tym, jak aplikacja przetwarza Twoje dane.',
          '**Powiadomienia**: możesz je włączyć lub wyciszyć.',
        ],
      },
    ],
  },
  {
    title: 'Najczęstsze pytania',
    blocks: [
      {
        type: 'faq',
        q: 'Kod do pokoju przestał działać. Co robić?',
        a: 'Kod ma ograniczony czas ważności. Poproś administratora o utworzenie nowego pokoju.',
      },
      {
        type: 'faq',
        q: 'Nie mogę zeskanować kodu QR.',
        a: 'Sprawdź, czy aplikacja ma zgodę na używanie aparatu w ustawieniach telefonu. Zawsze możesz wpisać 6-znakowy kod ręcznie.',
      },
      {
        type: 'faq',
        q: 'Administrator nie może rozpocząć sesji.',
        a: 'Do startu potrzebne są co najmniej dwie osoby w pokoju, razem z administratorem.',
      },
      {
        type: 'faq',
        q: 'Nie widzę powiadomień.',
        a: 'Sprawdź w zakładce **Ustawienia**, czy powiadomienia nie są wyciszone, oraz w ustawieniach telefonu, czy aplikacja ma na nie zgodę.',
      },
    ],
  },
];

function RichText({ text, style }: { text: string; style: object }) {
  const parts = text.split('**');

  return (
    <Text style={style}>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <Text key={i} style={styles.bold}>
            {part}
          </Text>
        ) : (
          part
        ),
      )}
    </Text>
  );
}

function renderBlock(block: Block, index: number) {
  switch (block.type) {
    case 'p':
      return <RichText key={index} text={block.text} style={styles.paragraph} />;

    case 'sub':
      return (
        <Text key={index} style={styles.subTitle}>
          {block.text}
        </Text>
      );

    case 'steps':
      return (
        <View key={index} style={styles.list}>
          {block.items.map((item, i) => (
            <View key={i} style={styles.row}>
              <View style={styles.stepCircle}>
                <Text style={styles.stepNumber}>{i + 1}</Text>
              </View>
              <RichText text={item} style={styles.rowText} />
            </View>
          ))}
        </View>
      );

    case 'bullets':
      return (
        <View key={index} style={styles.list}>
          {block.items.map((item, i) => (
            <View key={i} style={styles.row}>
              <View style={styles.bullet} />
              <RichText text={item} style={styles.rowText} />
            </View>
          ))}
        </View>
      );

    case 'faq':
      return (
        <View key={index} style={styles.faq}>
          <Text style={styles.faqQuestion}>{block.q}</Text>
          <RichText text={block.a} style={styles.paragraph} />
        </View>
      );
  }
}

export default function HelpScreen() {
  return (
    <View style={styles.container}>
      <BackButton />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Title title="Instrukcja" />
        <Text style={styles.subtitle}>Jak korzystać z aplikacji Matched</Text>

        {SECTIONS.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.card}>{section.blocks.map(renderBlock)}</View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0E0B0B',
  },

  content: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 60,
  },

  title: {
    color: Colors.text,
    fontFamily: Fonts.bold,
    fontSize: 30,
    textAlign: 'center',
  },

  subtitle: {
    marginTop: 8,
    marginBottom: 28,
    color: Colors.text,
    fontFamily: Fonts.regular,
    fontSize: 16,
    opacity: 0.7,
    textAlign: 'center',
  },

  section: {
    marginBottom: 28,
  },

  sectionTitle: {
    marginBottom: 12,
    color: Colors.text,
    fontFamily: Fonts.bold,
    fontSize: 22,
  },

  card: {
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.cardBackground,
  },

  subTitle: {
    marginTop: 8,
    marginBottom: 10,
    color: Colors.text,
    fontFamily: Fonts.bold,
    fontSize: 18,
  },

  paragraph: {
    marginBottom: 12,
    color: Colors.text,
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
  },

  bold: {
    fontFamily: Fonts.bold,
  },

  list: {
    marginBottom: 8,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },

  rowText: {
    flex: 1,
    color: Colors.text,
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
  },

  stepCircle: {
    width: 26,
    height: 26,
    marginRight: 12,
    marginTop: 0,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.green,
  },

  stepNumber: {
    color: Colors.text,
    fontFamily: Fonts.bold,
    fontSize: 14,
  },

  bullet: {
    width: 7,
    height: 7,
    marginRight: 14,
    marginLeft: 9,
    marginTop: 9,
    borderRadius: 4,
    backgroundColor: Colors.text,
    opacity: 0.7,
  },

  faq: {
    marginBottom: 6,
  },

  faqQuestion: {
    marginBottom: 6,
    color: Colors.text,
    fontFamily: Fonts.bold,
    fontSize: 17,
    lineHeight: 24,
  },
});