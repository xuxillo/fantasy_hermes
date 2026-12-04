import '@testing-library/jest-dom';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import Home from './page';
import { getBudget, getReminders, getSupertablao } from '@/lib/api';

jest.mock('@/lib/api');
jest.mock('@/lib/auth', () => ({
  useAuth: () => ({
    user: { id: 1, username: 'testuser', league_id: 1, user_league_id: 1, team_name: 'Test FC' },
    loading: false,
    leagueId: 1,
    userLeagueId: 1,
  }),
}));
jest.mock('@/components/MainNavigation/MainNavigation', () => () => <nav data-testid="main-nav">Navigation</nav>);

const mockBudget = {
  saldo: 50000000,
  pufo_permitido: 10000000,
  disponible_para_pujas: 60000000,
  comprometido_en_pujas: 5000000,
  en_negativo: false,
};

const mockSupertablao = [
  {
    id: 1,
    league_id: 1,
    type: 'mercado',
    title: '💰 Real Madrid FC ficha a Vinicius Jr',
    content: 'Ha pagado 45.000.000 € por Vinicius Jr. El mercado se mueve.',
    related_user_league_ids: '[1]',
    related_player_ids: '[1001]',
    matchday: null,
    created_at: new Date().toISOString(),
    read_by: '[]',
  },
  {
    id: 2,
    league_id: 1,
    type: 'salseo',
    title: '🤝 Intercambio entre Barça FC y Atlético FC',
    content: 'Barça FC cede a Pedri a cambio de 30.000.000 €.',
    related_user_league_ids: '[1,2]',
    related_player_ids: '[1002]',
    matchday: null,
    created_at: new Date(Date.now() - 3600000).toISOString(),
    read_by: '[]',
  },
  {
    id: 3,
    league_id: 1,
    type: 'jornada',
    title: '⚽ Jornada 5: ¡Goleada histórica!',
    content: 'Real Madrid FC marca 6 goles. Mbappé hace hat-trick.',
    related_user_league_ids: '[1]',
    related_player_ids: '[1003]',
    matchday: 5,
    created_at: new Date(Date.now() - 7200000).toISOString(),
    read_by: '[1]',
  },
];

describe('Home Page (Supertablón)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getBudget as jest.Mock).mockResolvedValue(mockBudget);
    (getReminders as jest.Mock).mockResolvedValue([]);
    (getSupertablao as jest.Mock).mockResolvedValue(mockSupertablao);
  });

  it('renders loading state initially', () => {
    (getBudget as jest.Mock).mockImplementation(() => new Promise(() => {}));
    (getReminders as jest.Mock).mockImplementation(() => new Promise(() => {}));
    (getSupertablao as jest.Mock).mockImplementation(() => new Promise(() => {}));

    render(<Home />);
    expect(screen.getByText('Cargando...')).toBeInTheDocument();
  });

  it('renders header with title and subtitle', async () => {
    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText('Gurutze Fantasy')).toBeInTheDocument();
      expect(screen.getByText('La liga que se narra sola')).toBeInTheDocument();
    });
  });

  it('renders budget section with formatted money', async () => {
    render(<Home />);

    await waitFor(() => {
      // "Tu poder de fuego" está dividido: icono + texto
      expect(screen.getByText(/Tu poder de fuego/i)).toBeInTheDocument();
      expect(screen.getByText('60.000.000 €')).toBeInTheDocument(); // disponible_para_pujas
      expect(screen.getByText('Saldo')).toBeInTheDocument();
      expect(screen.getByText('50.000.000 €')).toBeInTheDocument();
      expect(screen.getByText('Pufo')).toBeInTheDocument();
      expect(screen.getByText('10.000.000 €')).toBeInTheDocument();
      expect(screen.getByText('Comprometido')).toBeInTheDocument();
      expect(screen.getByText('5.000.000 €')).toBeInTheDocument();
    });
  });

  it('renders Supertablao cards with correct icons and colors', async () => {
    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText('SUPERTABLÓN')).toBeInTheDocument();
      expect(screen.getByText('La crónica de tu liga, escrita con intención')).toBeInTheDocument();
    });

    // Check mercado card
    await waitFor(() => {
      expect(screen.getByText('💰 MERCADO')).toBeInTheDocument();
      expect(screen.getByText('💰 Real Madrid FC ficha a Vinicius Jr')).toBeInTheDocument();
      expect(screen.getByText('Ha pagado 45.000.000 € por Vinicius Jr. El mercado se mueve.')).toBeInTheDocument();
    });

    // Check salseo card
    await waitFor(() => {
      expect(screen.getByText('🤝 SALSEO')).toBeInTheDocument();
      expect(screen.getByText('🤝 Intercambio entre Barça FC y Atlético FC')).toBeInTheDocument();
    });

    // Check jornada card
    await waitFor(() => {
      expect(screen.getByText('⚽ JORNADA')).toBeInTheDocument();
      expect(screen.getByText('⚽ Jornada 5: ¡Goleada histórica!')).toBeInTheDocument();
    });
  });

  it('shows "Ver en Mercado" button for entries with related players', async () => {
    render(<Home />);

    // Las 3 entradas de mock tienen related_player_ids, por lo que cada
    // tarjeta pinta su propio botón: 3 en total.
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /Ver en Mercado/i })).toHaveLength(3);
    });
  });

  it('shows load more button when more than 5 entries', async () => {
    const manyEntries = Array.from({ length: 10 }, (_, i) => ({
      ...mockSupertablao[0],
      id: i + 1,
      title: `Entry ${i + 1}`,
    }));
    (getSupertablao as jest.Mock).mockResolvedValue(manyEntries);

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Ver más historias/i })).toBeInTheDocument();
    });
  });

  it('toggles show more when load more button is clicked', async () => {
    const manyEntries = Array.from({ length: 10 }, (_, i) => ({
      ...mockSupertablao[0],
      id: i + 1,
      title: `Entry ${i + 1}`,
    }));
    (getSupertablao as jest.Mock).mockResolvedValue(manyEntries);

    render(<Home />);

    await waitFor(() => {
      const loadMoreBtn = screen.getByRole('button', { name: /Ver más historias/i });
      fireEvent.click(loadMoreBtn);
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Mostrar menos/i })).toBeInTheDocument();
    });
  });

  it('shows empty state when no supertablao entries', async () => {
    (getSupertablao as jest.Mock).mockResolvedValue([]);

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText('El Supertablón está en silencio')).toBeInTheDocument();
      expect(screen.getByText('Cuando haya fichajes, ofertas, goles o salseo... aparecerá aquí.')).toBeInTheDocument();
    });
  });

  it('shows pending reminders (ofertas, contratos, pujas)', async () => {
    (getReminders as jest.Mock).mockResolvedValue([
      { key: 'offer:1', tipo: 'oferta', texto: 'Oferta recibida por Pedri.' },
      { key: 'contract:101', tipo: 'contrato', texto: 'El contrato de Yamal expira esta jornada.' },
      { key: 'bids:active', tipo: 'pujas', texto: 'Tienes 1 puja en curso en el mercado.' },
    ]);

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText(/Tienes 3 avisos/)).toBeInTheDocument();
      expect(screen.getByText(/Oferta recibida por Pedri\./)).toBeInTheDocument();
      expect(screen.getByText(/El contrato de Yamal expira esta jornada\./)).toBeInTheDocument();
      expect(screen.getByText(/Tienes 1 puja en curso en el mercado\./)).toBeInTheDocument();
    });
  });
});