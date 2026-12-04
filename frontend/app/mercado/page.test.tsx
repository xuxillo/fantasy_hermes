import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import MercadoPage from './page';
import { getBudget, getMarket, getMyBids, getOffers, placeBid, respondToOffer } from '@/lib/api';
import { useAuth } from '@/lib/auth';

jest.mock('@/lib/api');
jest.mock('@/lib/auth');
jest.mock('@/components/MainNavigation/MainNavigation', () => () => <nav data-testid="main-nav">Navigation</nav>);

const mockBudget = {
  saldo: 50000000,
  pufo_permitido: 10000000,
  disponible_para_pujas: 60000000,
  comprometido_en_pujas: 5000000,
  en_negativo: false,
};

const mockMarket = {
  market: [
    {
      id: 1,
      league_id: 1,
      player_id: 1001,
      listed_date: '2026-01-15',
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      status: 'active',
      name: 'Vinicius Jr',
      short_name: 'Vini',
      position: 'DEL',
      role: 'DelanteroCentro',
      club_id: 1,
      club_name: 'Real Madrid',
      market_value: 45000000,
    },
    {
      id: 2,
      league_id: 1,
      player_id: 1002,
      listed_date: '2026-01-15',
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      status: 'active',
      name: 'Pedri',
      short_name: 'Pedri',
      position: 'MED',
      role: 'MedioCentro',
      club_id: 2,
      club_name: 'Barcelona',
      market_value: 38000000,
    },
    {
      id: 3,
      league_id: 1,
      player_id: 1003,
      listed_date: '2026-01-15',
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      status: 'active',
      name: 'Courtois',
      short_name: 'Courtois',
      position: 'POR',
      role: 'Portero',
      club_id: 1,
      club_name: 'Real Madrid',
      market_value: 22000000,
    },
  ],
  date: '2026-01-15',
};

const mockMyBids = { bids: [] };
const mockOffers = { received: [], sent: [] };

describe('Mercado Page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getBudget as jest.Mock).mockResolvedValue(mockBudget);
    (getMarket as jest.Mock).mockResolvedValue(mockMarket);
    (getMyBids as jest.Mock).mockResolvedValue(mockMyBids);
    (getOffers as jest.Mock).mockResolvedValue(mockOffers);
    (useAuth as jest.Mock).mockReturnValue({
      user: { id: 1, username: 'testuser' },
      loading: false,
      leagueId: 1,
      userLeagueId: 1,
    });
  });

  it('renders loading state initially', () => {
    (getBudget as jest.Mock).mockImplementation(() => new Promise(() => {}));
    (getMarket as jest.Mock).mockImplementation(() => new Promise(() => {}));
    (getMyBids as jest.Mock).mockImplementation(() => new Promise(() => {}));
    (getOffers as jest.Mock).mockImplementation(() => new Promise(() => {}));

    render(<MercadoPage />);
    expect(screen.getByText('Cargando mercado...')).toBeInTheDocument();
  });

  it('shows login prompt when not authenticated', async () => {
    (useAuth as jest.Mock).mockReturnValue({ user: null, loading: false, leagueId: null, userLeagueId: null });

    render(<MercadoPage />);

    await waitFor(() => {
      expect(screen.getByText('Inicia sesión para acceder al mercado')).toBeInTheDocument();
      // El párrafo completo lo divide el enlace "Perfil", así que buscamos por prefijo
      expect(screen.getByText(/No hay sesión activa/)).toBeInTheDocument();
    });
  });

  it('renders header and finance summary when authenticated', async () => {
    render(<MercadoPage />);

    await waitFor(() => {
      expect(screen.getByText('Mercado')).toBeInTheDocument();
      expect(screen.getByText('Compra, vende y mejora tu plantilla')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText('Saldo actual')).toBeInTheDocument();
      // "🟢 50.000.000 €" y "🔴 10.000.000 €" aparecen dos veces:
      // en su tarjeta y dentro de la fila "Disponible para pujas"
      expect(screen.getAllByText('🟢 50.000.000 €')).toHaveLength(2);
      expect(screen.getByText('Pufo permitido')).toBeInTheDocument();
      expect(screen.getAllByText('🔴 10.000.000 €')).toHaveLength(2);
      expect(screen.getByText('Disponible para pujas')).toBeInTheDocument();
      expect(screen.getByText('= 60.000.000 €')).toBeInTheDocument();
    });
  });

  it('renders search and filter controls', async () => {
    render(<MercadoPage />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText('🔍 Buscar jugador...')).toBeInTheDocument();
      expect(screen.getByRole('combobox', { name: 'Filtrar por posición' })).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Club...')).toBeInTheDocument();
      expect(screen.getByRole('combobox', { name: 'Filtrar por situación' })).toBeInTheDocument();
    });
  });

  it('filters market by search term', async () => {
    render(<MercadoPage />);

    await waitFor(() => {
      expect(screen.getByText('Vinicius Jr')).toBeInTheDocument();
      expect(screen.getByText('Pedri')).toBeInTheDocument();
      expect(screen.getByText('Courtois')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText('🔍 Buscar jugador...'), { target: { value: 'Vini' } });

    await waitFor(() => {
      expect(screen.getByText('Vinicius Jr')).toBeInTheDocument();
      expect(screen.queryByText('Pedri')).not.toBeInTheDocument();
      expect(screen.queryByText('Courtois')).not.toBeInTheDocument();
    });
  });

  it('filters market by position', async () => {
    render(<MercadoPage />);

    await waitFor(() => {
      expect(screen.getByText('Vinicius Jr')).toBeInTheDocument();
      expect(screen.getByText('Pedri')).toBeInTheDocument();
      expect(screen.getByText('Courtois')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByRole('combobox', { name: 'Filtrar por posición' }), { target: { value: 'DEL' } });

    await waitFor(() => {
      expect(screen.getByText('Vinicius Jr')).toBeInTheDocument();
      expect(screen.queryByText('Pedri')).not.toBeInTheDocument();
      expect(screen.queryByText('Courtois')).not.toBeInTheDocument();
    });
  });

  it('opens offer dialog when "Hacer oferta" button is clicked', async () => {
    render(<MercadoPage />);

    // Esperar a que cargue el mercado
    await screen.findAllByText('Vinicius Jr');

    // Cada fila de mercado tiene su propio botón "Hacer oferta"
    fireEvent.click(screen.getAllByRole('button', { name: 'Hacer oferta' })[0]);

    const dialog = await screen.findByRole('dialog', { name: 'Hacer oferta' });

    await waitFor(() => {
      // Título y subtítulo (jugador · posición · club)
      expect(within(dialog).getByRole('heading', { name: 'Hacer oferta' })).toBeInTheDocument();
      expect(within(dialog).getByText('Vinicius Jr · DEL · Real Madrid')).toBeInTheDocument();
      // La cantidad llega precargada con el valor de mercado del jugador
      // (jsdom devuelve el value de un input type="number" como number)
      const input = within(dialog).getByLabelText('Tu oferta (€)');
      expect(input).toHaveValue(45000000);
      expect(within(dialog).getByText('Mín:')).toBeInTheDocument();
      expect(within(dialog).getByText('45.000.000 €')).toBeInTheDocument();
      expect(within(dialog).getByText('Máx:')).toBeInTheDocument();
      expect(within(dialog).getByText('60.000.000 €')).toBeInTheDocument();
      // Con la cantidad precargada (válida) el botón de envío está activo
      expect(within(dialog).getByRole('button', { name: 'Enviar oferta' })).toBeEnabled();
    });
  });

  it('disables "Enviar oferta" when amount is below market value', async () => {
    render(<MercadoPage />);

    // Esperar a que cargue el mercado
    await screen.findAllByText('Vinicius Jr');
    fireEvent.click(screen.getAllByRole('button', { name: 'Hacer oferta' })[0]);
    const dialog = await screen.findByRole('dialog', { name: 'Hacer oferta' });

    // 10M < valor de mercado (45M): la oferta no es válida y el botón se bloquea
    const input = within(dialog).getByLabelText('Tu oferta (€)');
    fireEvent.change(input, { target: { value: '10000000' } });

    expect(within(dialog).getByRole('button', { name: 'Enviar oferta' })).toBeDisabled();
  });

  it('disables "Enviar oferta" when amount exceeds available budget', async () => {
    render(<MercadoPage />);

    // Esperar a que cargue el mercado
    await screen.findAllByText('Vinicius Jr');
    fireEvent.click(screen.getAllByRole('button', { name: 'Hacer oferta' })[0]);
    const dialog = await screen.findByRole('dialog', { name: 'Hacer oferta' });

    // 70M > disponible para pujas (60M): la oferta no es válida y el botón se bloquea
    const input = within(dialog).getByLabelText('Tu oferta (€)');
    fireEvent.change(input, { target: { value: '70000000' } });

    expect(within(dialog).getByRole('button', { name: 'Enviar oferta' })).toBeDisabled();
  });

  it('closes the dialog with the Cancelar button', async () => {
    render(<MercadoPage />);

    // Esperar a que cargue el mercado y abrir el diálogo
    await screen.findAllByText('Vinicius Jr');
    fireEvent.click(screen.getAllByRole('button', { name: 'Hacer oferta' })[0]);
    const dialog = await screen.findByRole('dialog', { name: 'Hacer oferta' });

    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('renders user offers section when offers exist', async () => {
    const mockReceivedOffers = [{
      id: 1,
      from_user_league_id: 2,
      to_user_league_id: 1,
      target_player_id: 1001,
      offered_cash: 20000000,
      offered_player_ids: [],
      status: 'pending',
      created_at: new Date().toISOString(),
      from_username: 'user2',
      from_team: 'Barcelona FC',
      to_username: 'testuser',
      to_team: 'Real Madrid FC',
      player_name: 'Vinicius Jr',
      player_position: 'DEL',
      player_market_value: 45000000,
    }];
    (getOffers as jest.Mock).mockResolvedValue({ received: mockReceivedOffers, sent: [] });

    render(<MercadoPage />);

    // "Vinicius Jr" aparece en mercado y en ofertas
    await screen.findAllByText('Vinicius Jr');

    await waitFor(() => {
      expect(screen.getByText('Ofertas entre usuarios')).toBeInTheDocument();
      expect(screen.getByText('Recibidas')).toBeInTheDocument();
      expect(screen.getByText('Vinicius Jr (DEL)')).toBeInTheDocument();
      expect(screen.getByText('De: Barcelona FC')).toBeInTheDocument();
      expect(screen.getByText('Valor: 20.000.000 €')).toBeInTheDocument();
    });
  });

  it('renders my bids section when bids exist', async () => {
    const mockBids = {
      bids: [{
        id: 1,
        market_player_id: 1,
        user_league_id: 1,
        amount: 50000000,
        created_at: new Date().toISOString(),
        is_winning: 1,
        player_id: 1001,
        listed_date: '2026-01-15',
        expires_at: new Date(Date.now() + 86400000).toISOString(),
        name: 'Vinicius Jr',
        short_name: 'Vini',
        position: 'DEL',
        club_name: 'Real Madrid',
        market_value: 45000000,
        photo_url: '/sofa/imagenes/jugadores/19356.webp',
        club_crest_url: '/sofa/imagenes/equipos/2816.png',
      }],
    };
    (getMyBids as jest.Mock).mockResolvedValue(mockBids);

    render(<MercadoPage />);

    // "Vinicius Jr" aparece en mercado y en mis pujas
    await screen.findAllByText('Vinicius Jr');

    await waitFor(() => {
      expect(screen.getByText('Mi actividad')).toBeInTheDocument();
      const viniElements = screen.getAllByText('Vinicius Jr');
      expect(viniElements.length).toBeGreaterThanOrEqual(2); // mercado + mis pujas
      expect(screen.getByText('50.000.000 €')).toBeInTheDocument();
    });
  });

  it('places a bid successfully', async () => {
    (placeBid as jest.Mock).mockResolvedValue({ success: true });

    render(<MercadoPage />);

    // Esperar a que cargue el mercado y abrir el diálogo del primer jugador
    await screen.findAllByText('Vinicius Jr');
    fireEvent.click(screen.getAllByRole('button', { name: 'Hacer oferta' })[0]);
    const dialog = await screen.findByRole('dialog', { name: 'Hacer oferta' });

    const input = within(dialog).getByLabelText('Tu oferta (€)');
    fireEvent.change(input, { target: { value: '50000000' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Enviar oferta' }));

    await waitFor(() => {
      // leagueId=1, marketPlayerId=1 (id del jugador de mercado), cantidad=50M
      expect(placeBid).toHaveBeenCalledWith(1, 1, 50000000);
    });

    // Al resolverse, el diálogo se cierra
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('accepts a received user offer', async () => {
    (respondToOffer as jest.Mock).mockResolvedValue({ success: true, action: 'accept' });
    (getOffers as jest.Mock).mockResolvedValue({
      received: [{
        id: 1,
        from_user_league_id: 2,
        to_user_league_id: 1,
        target_player_id: 1001,
        offered_cash: 20000000,
        offered_player_ids: [],
        status: 'pending',
        created_at: new Date().toISOString(),
        from_username: 'user2',
        from_team: 'Barcelona FC',
        to_username: 'testuser',
        to_team: 'Real Madrid FC',
        player_name: 'Vinicius Jr',
        player_position: 'DEL',
        player_market_value: 45000000,
      }],
      sent: [],
    });

    render(<MercadoPage />);

    const acceptBtn = await screen.findByRole('button', { name: 'Aceptar' });
    fireEvent.click(acceptBtn);

    await waitFor(() => {
      expect(respondToOffer).toHaveBeenCalledWith(1, 1, 'accept');
    });
  });
});