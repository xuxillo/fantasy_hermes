import '@testing-library/jest-dom';
import { 
  getBudget, 
  getOffers, 
  getSupertablao, 
  getMarket, 
  getMyBids, 
  placeBid, 
  createUserOffer, 
  respondToOffer,
  getSquad,
  getMatchdaySquad,
  updateMatchdaySquad,
  getFantasyStandings,
  getAchievements,
  getLeague,
  getLeagueStatus,
  getStandings,
  getPlayers,
  getPlayer,
  getMatches,
  refreshMarket,
  requestPasswordReset,
  resetPassword,
  resetLeague,
  grantLeagueBudget,
  setLeagueMarketSize,
  getLeagueTransfers,
  cancelLeagueTransfer,
  getLeagueSofaStatus,
  refreshLeagueSofa
} from './api';

global.fetch = jest.fn();

describe('lib/api - Fantasy API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (global.fetch as jest.Mock).mockClear();
  });

  const mockResponse = (data: any, ok = true, status = 200) => ({
    ok,
    status,
    json: jest.fn().mockResolvedValue(data),
  });

  describe('getBudget', () => {
    it('fetches budget info successfully', async () => {
      const mockBudget = {
        saldo: 50000000,
        pufo_permitido: 10000000,
        disponible_para_pujas: 60000000,
        comprometido_en_pujas: 5000000,
        en_negativo: false,
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse(mockBudget));

      const result = await getBudget(1);

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/1/budget',
        expect.objectContaining({
          credentials: 'include',
          headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
        })
      );
      expect(result).toEqual(mockBudget);
    });

    it('throws error on API failure', async () => {
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse(null, false, 500));

      await expect(getBudget(1)).rejects.toThrow('Budget API error: 500');
    });
  });

  describe('getOffers', () => {
    it('fetches offers successfully', async () => {
      const mockOffers = {
        received: [{ id: 1, status: 'pending' }],
        sent: [{ id: 2, status: 'accepted' }],
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse(mockOffers));

      const result = await getOffers(1);

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/1/offers',
        expect.objectContaining({ credentials: 'include' })
      );
      expect(result).toEqual(mockOffers);
    });
  });

  describe('createUserOffer', () => {
    it('creates offer successfully', async () => {
      const mockResult = { id: 1, status: 'pending' };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse(mockResult));

      const result = await createUserOffer(1, 1001, 50000000, [1002]);

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/1/offers',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ target_player_id: 1001, cash: 50000000, player_ids: [1002] }),
          credentials: 'include',
        })
      );
      expect(result).toEqual(mockResult);
    });

    it('throws error with detail message on failure', async () => {
      (global.fetch as jest.Mock).mockResolvedValue(
        mockResponse({ detail: 'Oferta muy baja' }, false, 400)
      );

      await expect(createUserOffer(1, 1001, 1000, [])).rejects.toThrow('Oferta muy baja');
    });
  });

  describe('respondToOffer', () => {
    it('responds to offer successfully', async () => {
      const mockResult = { success: true, action: 'accept' };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse(mockResult));

      const result = await respondToOffer(1, 1, 'accept');

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/1/offers/1/respond',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ action: 'accept' }),
          credentials: 'include',
        })
      );
      expect(result).toEqual(mockResult);
    });
  });

  describe('getSupertablao', () => {
    it('fetches supertablao entries', async () => {
      const mockEntries = [
        { id: 1, type: 'mercado', title: 'Test', content: 'Content', created_at: new Date().toISOString() },
      ];
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse({ entries: mockEntries }));

      const result = await getSupertablao(1, 20);

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/1/supertablon?limit=20',
        expect.objectContaining({ credentials: 'include' })
      );
      expect(result).toEqual(mockEntries);
    });
  });

  describe('getMarket', () => {
    it('fetches market players', async () => {
      const mockMarket = {
        market: [{ id: 1, name: 'Player 1', market_value: 1000000 }],
        date: '2026-01-15',
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse(mockMarket));

      const result = await getMarket(1);

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/1/market',
        expect.objectContaining({ credentials: 'include' })
      );
      expect(result).toEqual(mockMarket);
    });
  });

  describe('refreshMarket', () => {
    it('refreshes market', async () => {
      const mockMarket = { market: [], date: '2026-01-15' };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse(mockMarket));

      const result = await refreshMarket(1);

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/1/market/refresh',
        expect.objectContaining({ method: 'POST', credentials: 'include' })
      );
      expect(result).toEqual(mockMarket);
    });
  });

  describe('placeBid', () => {
    it('places bid successfully', async () => {
      const mockResult = { success: true };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse(mockResult));

      const result = await placeBid(1, 1, 50000000);

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/1/market/1/bid',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ amount: 50000000 }),
          credentials: 'include',
        })
      );
      expect(result).toEqual(mockResult);
    });
  });

  describe('getMyBids', () => {
    it('fetches my bids', async () => {
      const mockBids = { bids: [{ id: 1, amount: 50000000 }] };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse(mockBids));

      const result = await getMyBids(1);

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/1/my-bids',
        expect.objectContaining({ credentials: 'include' })
      );
      expect(result).toEqual(mockBids);
    });
  });

  describe('getSquad', () => {
    it('fetches squad players', async () => {
      const mockSquad = { squad: [{ id: 1, name: 'Player 1' }] };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse(mockSquad));

      const result = await getSquad(1);

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/1/squad',
        expect.objectContaining({ credentials: 'include' })
      );
      expect(result).toEqual(mockSquad.squad);
    });
  });

  describe('getMatchdaySquad', () => {
    it('fetches matchday squad', async () => {
      const mockSquad = { id: 1, lineup: [] };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse(mockSquad));

      const result = await getMatchdaySquad(1, 5);

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/1/matchday/5',
        expect.objectContaining({ credentials: 'include' })
      );
      expect(result).toEqual(mockSquad);
    });
  });

  describe('updateMatchdaySquad', () => {
    it('updates matchday squad', async () => {
      const mockResult = { success: true };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse(mockResult));

      const result = await updateMatchdaySquad(1, 5, { formation: '4-3-3', lineup: [], captain_id: 1 });

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/1/matchday/5',
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify({ formation: '4-3-3', lineup: [], captain_id: 1 }),
          credentials: 'include',
        })
      );
      expect(result).toEqual(mockResult);
    });
  });

  describe('getFantasyStandings', () => {
    it('fetches fantasy standings', async () => {
      const mockStandings = [{ user_league_id: 1, team_name: 'Team 1', points: 50 }];
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse({ standings: mockStandings }));

      const result = await getFantasyStandings(1, 5);

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/1/standings?matchday=5',
        expect.objectContaining({ credentials: 'include' })
      );
      expect(result).toEqual(mockStandings);
    });

    it('fetches standings without matchday param', async () => {
      const mockStandings = [{ user_league_id: 1, team_name: 'Team 1', points: 50 }];
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse({ standings: mockStandings }));

      const result = await getFantasyStandings(1);

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/1/standings',
        expect.objectContaining({ credentials: 'include' })
      );
      expect(result).toEqual(mockStandings);
    });
  });

  describe('getAchievements', () => {
    it('fetches achievements', async () => {
      const mockAchievements = [{ type: 'top_scorer', title: 'Máximo goleador', owner: 'Team 1', value: 25 }];
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse({ achievements: mockAchievements }));

      const result = await getAchievements(1);

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/1/achievements',
        expect.objectContaining({ credentials: 'include' })
      );
      expect(result).toEqual(mockAchievements);
    });
  });

  describe('getLeague', () => {
    it('fetches league info', async () => {
      const mockLeague = { id: 1, name: 'Test League', owner_id: 1 };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse(mockLeague));

      const result = await getLeague(1);

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/1',
        expect.objectContaining({ credentials: 'include' })
      );
      expect(result).toEqual(mockLeague);
    });
  });

  describe('getLeagueStatus', () => {
    it('fetches league live status', async () => {
      const mockStatus = { league_id: 1, current_matchday: 5, results_available: false };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse(mockStatus));

      const result = await getLeagueStatus(1);

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/1/status',
        expect.objectContaining({ credentials: 'include' })
      );
      expect(result).toEqual(mockStatus);
    });
  });
});

describe('lib/api - SofaScore API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (global.fetch as jest.Mock).mockClear();
  });

  const mockResponse = (data: any, ok = true, status = 200) => ({
    ok,
    status,
    json: jest.fn().mockResolvedValue(data),
  });

  describe('getStandings', () => {
    it('fetches standings with optional params', async () => {
      const mockStandings = [{ team_id: 1, team: 'Real Madrid', points: 85 }];
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse({ standings: mockStandings }));

      const result = await getStandings(1, 2026);

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/sofa/api/standings?torneo_id=1&temporada_id=2026'
      );
      expect(result).toEqual(mockStandings);
    });

    it('fetches standings without params', async () => {
      const mockStandings = [{ team_id: 1, team: 'Real Madrid', points: 85 }];
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse({ standings: mockStandings }));

      const result = await getStandings();

      expect(global.fetch).toHaveBeenCalledWith('/api/sofa/api/standings');
      expect(result).toEqual(mockStandings);
    });
  });

  describe('getPlayers', () => {
    it('fetches players with query', async () => {
      const mockPlayers = [{ id: 1, name: 'Vinicius Jr' }];
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse({ players: mockPlayers }));

      const result = await getPlayers('Vini');

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/sofa/api/players?q=Vini'
      );
      expect(result).toEqual(mockPlayers);
    });
  });

  describe('getPlayer', () => {
    it('fetches player detail', async () => {
      const mockPlayer = { id: 1, name: 'Vinicius Jr', aggregate: { goals: 20 } };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse(mockPlayer));

      const result = await getPlayer(1);

      expect(global.fetch).toHaveBeenCalledWith('/api/sofa/api/player/1');
      expect(result).toEqual(mockPlayer);
    });
  });

  describe('getMatches', () => {
    it('fetches matches with limit', async () => {
      const mockMatches = [{ id: 1, local: 'Real Madrid', visitante: 'Barcelona' }];
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse({ partidos: mockMatches }));

      const result = await getMatches(10);

      expect(global.fetch).toHaveBeenCalledWith('/api/sofa/api/matches?limite=10');
      expect(result).toEqual(mockMatches);
    });
  });

  describe('requestPasswordReset', () => {
    it('envía el POST a /auth/request-reset y devuelve ok', async () => {
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse({ ok: true }));

      const result = await requestPasswordReset('xuxillo@gmail.com');

      expect(result).toEqual({ ok: true });
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/auth/request-reset',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ email: 'xuxillo@gmail.com' }),
        })
      );
    });

    it('lanza el detalle del error si el backend responde 429 (cooldown)', async () => {
      (global.fetch as jest.Mock).mockResolvedValue(
        mockResponse({ detail: 'Para no abusar del correo, espera un minuto antes de pedir otro enlace.' }, false, 429)
      );

      await expect(requestPasswordReset('xuxillo@gmail.com')).rejects.toThrow('Para no abusar');
    });
  });

  describe('resetPassword', () => {
    it('envía el POST a /auth/reset-password con token y new_password', async () => {
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse({ ok: true, username: 'xuxillo' }));

      const result = await resetPassword('TOKEN-123', 'nueva123');

      expect(result).toEqual({ ok: true, username: 'xuxillo' });
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/auth/reset-password',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ token: 'TOKEN-123', new_password: 'nueva123' }),
        })
      );
    });

    it('lanza el detalle del error si el enlace ya no es válido', async () => {
      (global.fetch as jest.Mock).mockResolvedValue(
        mockResponse({ detail: 'Este enlace de recuperación ya no es válido (caducado o ya usado).' }, false, 400)
      );

      await expect(resetPassword('TOKEN-FALSO', 'nueva123')).rejects.toThrow('ya no es válido');
    });
  });

  describe('administración de la liga (creador)', () => {
    it('resetLeague envía la jornada elegida a /leagues/:id/reset', async () => {
      (global.fetch as jest.Mock).mockResolvedValue(
        mockResponse({ league_id: 423, from_matchday: 7, teams: 6 })
      );

      const result = await resetLeague(423, 7);

      expect(result).toEqual({ league_id: 423, from_matchday: 7, teams: 6 });
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/423/reset',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ from_matchday: 7 }),
        })
      );
    });

    it('resetLeague sin jornada envía null (jornada real en curso)', async () => {
      (global.fetch as jest.Mock).mockResolvedValue(
        mockResponse({ league_id: 423, from_matchday: 5, teams: 6 })
      );

      await resetLeague(423);

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/423/reset',
        expect.objectContaining({
          body: JSON.stringify({ from_matchday: null }),
        })
      );
    });

    it('grantLeagueBudget y setLeagueMarketSize mandan el POST correcto', async () => {
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse({ user_league_id: 528, amount: 1000000, budget: 57400000 }));
      await grantLeagueBudget(423, 528, 1000000);
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/423/admin/budget',
        expect.objectContaining({
          body: JSON.stringify({ user_league_id: 528, amount: 1000000, description: null }),
        })
      );

      (global.fetch as jest.Mock).mockResolvedValue(mockResponse({ market_size: 15 }));
      const out = await setLeagueMarketSize(423, 15);
      expect(out).toEqual({ market_size: 15 });
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/423/admin/market',
        expect.objectContaining({ body: JSON.stringify({ market_size: 15 }) })
      );
    });

    it('getLeagueTransfers devuelve pujas ganadas y ofertas aceptadas', async () => {
      const data = {
        purchases: [{ id: 1, player: 'Iñaki', team_name: '10Lionel10', amount: -2000000, created_at: 'x' }],
        offers: [{ id: 2, target_player: 'Pape', offered_players: [], offered_cash: 0, offerer_team: 'A', target_team: 'B', responded_at: null }],
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse(data));

      const out = await getLeagueTransfers(423);

      expect(out).toEqual(data);
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/423/admin/transfers',
        expect.anything()
      );
    });

    it('cancelLeagueTransfer cancela un fichaje y propaga el detalle del error', async () => {
      (global.fetch as jest.Mock).mockResolvedValue(
        mockResponse({ kind: 'purchase', cancelled: true, player_id: 12 })
      );
      await cancelLeagueTransfer(423, 'purchase', 1);
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/423/admin/transfers/cancel',
        expect.objectContaining({ body: JSON.stringify({ kind: 'purchase', ref_id: 1 }) })
      );

      (global.fetch as jest.Mock).mockResolvedValue(
        mockResponse({ detail: 'Ese jugador ya no está en la plantilla' }, false, 400)
      );
      await expect(cancelLeagueTransfer(423, 'offer', 99)).rejects.toThrow('ya no está');
    });

    it('getLeagueSofaStatus devuelve el estado del auto-update de SofaScore', async () => {
      const data = {
        en_progreso: false,
        ultimo: { ok: true, inicio: '2026-02-10 10:00:00', duracion_s: 320.5 },
        datos: {
          total_partidos: 380,
          por_categoria: { finalizados: 71, sin_jugar: 309 },
          rondas: [
            { ronda: 1, partidos: 10, finalizados: 10, en_juego: 0, eventos_con_stats: 10, registros_stats: 455 },
          ],
          rondas_con_stats: [1, 2, 3, 4],
        },
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse(data));

      const out = await getLeagueSofaStatus(423);

      expect(out).toEqual(data);
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/423/admin/sofa-status',
        expect.anything()
      );
    });

    it('refreshLeagueSofa lanza el refresco y propaga el detalle del error', async () => {
      (global.fetch as jest.Mock).mockResolvedValue(
        mockResponse({ en_progreso: true, lanzado: true, ultimo: null })
      );
      const out = await refreshLeagueSofa(423);
      expect(out.lanzado).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fantasy/leagues/423/admin/sofa-refresh',
        expect.objectContaining({ method: 'POST' })
      );

      (global.fetch as jest.Mock).mockResolvedValue(
        mockResponse({ detail: 'Only the league creator can do this' }, false, 403)
      );
      await expect(refreshLeagueSofa(423)).rejects.toThrow('creator');
    });
  });
});