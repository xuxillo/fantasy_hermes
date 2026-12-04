"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./page.module.css";
import MainNavigation from "@/components/MainNavigation/MainNavigation";
import PlayerPhoto from "@/components/media/PlayerPhoto";
import ClubCrest from "@/components/media/ClubCrest";
import { getBudget, getMarket, getMyBids, getOffers, placeBid, cancelBid, respondToOffer, type BudgetInfo, type MarketPlayer, type Bid, type Offer } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const formatearValor = (v: number) => new Intl.NumberFormat("es-ES").format(v) + " €";

const POSITIONS = ["POR", "DEF", "MED", "DEL"] as const;
type Position = typeof POSITIONS[number];

const SITUATIONS = ["Todos", "En puja", "Sin pujas", "Expirando hoy"] as const;
type Situation = typeof SITUATIONS[number];

export default function MercadoPage() {
  const { user, loading: authLoading, leagueId } = useAuth();
  const [budget, setBudget] = useState<BudgetInfo | null>(null);
  const [market, setMarket] = useState<MarketPlayer[]>([]);
  const [myBids, setMyBids] = useState<Bid[]>([]);
  const [offers, setOffers] = useState<{ received: Offer[]; sent: Offer[] }>({ received: [], sent: [] });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [positionFilter, setPositionFilter] = useState<Position | "Todos">("Todos");
  const [clubFilter, setClubFilter] = useState("");
  const [situationFilter, setSituationFilter] = useState<Situation>("Todos");

  const [bidDialogOpen, setBidDialogOpen] = useState(false);
  const [bidPlayer, setBidPlayer] = useState<MarketPlayer | null>(null);
  const [bidAmount, setBidAmount] = useState("");
  const [bidError, setBidError] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user || !leagueId) {
      setLoading(false);
      return;
    }
    Promise.all([
      getBudget(leagueId),
      getMarket(leagueId),
      getMyBids(leagueId),
      getOffers(leagueId),
    ])
      .then(([b, m, mb, o]) => {
        setBudget(b);
        setMarket(m.market);
        setMyBids(mb.bids);
        setOffers(o);
      })
      .catch((e) => console.error("Mercado load error:", e))
      .finally(() => setLoading(false));
  }, [authLoading, leagueId, user]);

  const handleBid = async (marketPlayerId: number, amount: number) => {
    if (!leagueId) return;
    try {
      await placeBid(leagueId, marketPlayerId, amount);
      const [b, mb] = await Promise.all([getBudget(leagueId), getMyBids(leagueId)]);
      setBudget(b);
      setMyBids(mb.bids);
      closeBidDialog();
    } catch (e) {
      alert("Error al pujar: " + e);
    }
  };

  const openBidDialog = (player: MarketPlayer, prefillAmount?: number) => {
    setBidPlayer(player);
    setBidAmount(String(prefillAmount ?? player.market_value));
    setBidError("");
    setBidDialogOpen(true);
  };

  // "Modificar puja" reabre el diálogo con la cantidad actual de la puja.
  const openModifyBid = (bid: Bid) => {
    const marketPlayer: MarketPlayer = {
      id: bid.market_player_id,
      league_id: leagueId ?? 0,
      player_id: bid.player_id,
      listed_date: bid.listed_date,
      expires_at: bid.expires_at,
      status: "active",
      name: bid.name,
      short_name: bid.short_name,
      position: bid.position,
      role: null,
      club_id: null,
      club_name: bid.club_name,
      market_value: bid.market_value,
      photo_url: bid.photo_url,
      club_crest_url: bid.club_crest_url,
    };
    openBidDialog(marketPlayer, bid.amount);
  };

  const handleCancelBid = async (bid: Bid) => {
    if (!leagueId) return;
    if (!confirm(`¿Cancelar tu puja por ${bid.name}?`)) return;
    try {
      await cancelBid(leagueId, bid.id);
      const [b, mb] = await Promise.all([getBudget(leagueId), getMyBids(leagueId)]);
      setBudget(b);
      setMyBids(mb.bids);
    } catch (e) {
      alert("Error al cancelar la puja: " + e);
    }
  };

  const closeBidDialog = () => {
    setBidDialogOpen(false);
    setBidPlayer(null);
    setBidAmount("");
    setBidError("");
  };

  const validateBid = (): boolean => {
    if (!bidPlayer || !budget) return false;
    const amount = parseInt(bidAmount.replace(/\D/g, ""), 10);
    if (isNaN(amount)) {
      setBidError("Introduce una cantidad válida");
      return false;
    }
    if (amount < bidPlayer.market_value) {
      setBidError(`Mínimo: ${formatearValor(bidPlayer.market_value)}`);
      return false;
    }
    if (amount > budget.disponible_para_pujas) {
      setBidError(`Máximo disponible: ${formatearValor(budget.disponible_para_pujas)}`);
      return false;
    }
    setBidError("");
    return true;
  };

  const confirmBid = () => {
    if (!validateBid() || !bidPlayer) return;
    const amount = parseInt(bidAmount.replace(/\D/g, ""), 10);
    handleBid(bidPlayer.id, amount);
  };

  // Respond to offer
  const handleOfferResponse = async (offerId: number, action: "accept" | "reject") => {
    if (!leagueId) return;
    try {
      await respondToOffer(leagueId, offerId, action);
      const o = await getOffers(leagueId);
      setOffers(o);
    } catch (e) {
      alert("Error: " + e);
    }
  };

  const filteredMarket = market.filter((p) => {
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (positionFilter !== "Todos" && p.position !== positionFilter) return false;
    if (clubFilter && p.club_name && !p.club_name.toLowerCase().includes(clubFilter.toLowerCase())) return false;
    if (situationFilter !== "Todos") {
      const hasBid = myBids.some((b) => b.player_id === p.id);
      const expiresSoon = new Date(p.expires_at).getTime() - Date.now() < 24 * 60 * 60 * 1000;
      if (situationFilter === "En puja" && !hasBid) return false;
      if (situationFilter === "Sin pujas" && hasBid) return false;
      if (situationFilter === "Expirando hoy" && !expiresSoon) return false;
    }
    return true;
  });

  // --- Validación "pura" (sin tocar estado) para el botón ---
  // NOTA: validar el formulario NO debe llamar a setState durante el render
  // (provocaba un bucle infinito de renders).
  const bidAmountNum = parseInt(bidAmount.replace(/\D/g, ""), 10);
  const bidIsValid =
    !!bidPlayer &&
    !!budget &&
    !isNaN(bidAmountNum) &&
    bidAmountNum >= bidPlayer.market_value &&
    bidAmountNum <= budget.disponible_para_pujas;

  if (loading || authLoading) return <div className={styles.page}>Cargando mercado...</div>;
  if (!user) {
    return (
      <main className={styles.page}>
        <header className={styles.header}>
          <h1>Mercado</h1>
          <p>Inicia sesión para acceder al mercado</p>
        </header>
        <MainNavigation />
        <section className={styles.section}>
          <p>No hay sesión activa. Ve a <a href="/perfil">Perfil</a> para iniciar sesión.</p>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.page}>

      {/* CABECERA */}
      <header className={styles.header}>
        <h1>Mercado</h1>
        <p>Compra, vende y mejora tu plantilla</p>
      </header>

      <MainNavigation />

      {/* RESUMEN ECONÓMICO */}
      <section className={styles.finance}>
        <div className={styles.financeCard}>
          <span>Saldo actual</span>
          <strong className={budget?.en_negativo ? styles.red : styles.green}>
            {budget ? (budget.en_negativo ? "🔴 " : "🟢 ") + formatearValor(budget.saldo) : "—"}
          </strong>
        </div>

        <div className={styles.financeCard}>
          <span>Pufo permitido</span>
          <strong className={styles.red}>
            🔴 {budget ? formatearValor(budget.pufo_permitido) : "—"}
          </strong>
        </div>

        <div className={styles.financeWide}>
          <span>Disponible para pujas</span>
          <strong>
            {budget ? (
              <>
                <span className={styles.green}>🟢 {formatearValor(budget.saldo)}</span>
                {" + "}
                <span className={styles.red}>🔴 {formatearValor(budget.pufo_permitido)}</span>
                <span className={styles.total}> = {formatearValor(budget.disponible_para_pujas)}</span>
              </>
            ) : "—"}
          </strong>
        </div>
      </section>

      {/* BUSCADOR Y FILTROS */}
      <section className={styles.searchBlock}>
        <input
          type="text"
          placeholder="🔍 Buscar jugador..."
          className={styles.searchInput}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className={styles.filters}>
          <select
            className={styles.filterSelect}
            aria-label="Filtrar por posición"
            value={positionFilter}
            onChange={(e) => setPositionFilter(e.target.value as Position | "Todos")}
          >
            <option value="Todos">Todas las posiciones</option>
            {POSITIONS.map((pos) => <option key={pos} value={pos}>{pos}</option>)}
          </select>
          <input
            type="text"
            placeholder="Club..."
            className={styles.filterInput}
            value={clubFilter}
            onChange={(e) => setClubFilter(e.target.value)}
          />
          <select
            className={styles.filterSelect}
            aria-label="Filtrar por situación"
            value={situationFilter}
            onChange={(e) => setSituationFilter(e.target.value as Situation)}
          >
            {SITUATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </section>

      {/* AVISOS */}
      {myBids.length > 0 && (
        <section className={styles.alerts}>
          <div className={styles.alertCard}>
            🔥 Tienes {myBids.length} puja{myBids.length > 1 ? "s" : ""} activa{myBids.length > 1 ? "s" : ""}
          </div>
        </section>
      )}

      {/* MERCADO */}
      <section className={styles.marketSection}>
        <h2>Jugadores disponibles ({filteredMarket.length})</h2>

        <div className={styles.marketList}>
          {filteredMarket.length === 0 ? (
            <p>No hay jugadores que coincidan con los filtros.</p>
          ) : (
            filteredMarket.map((player) => (
              <div key={player.id} className={styles.marketRow}>
                <div className={styles.playerMedia}>
                  <PlayerPhoto src={player.photo_url} name={player.name} size={48} />
                  <div className={styles.crestChip}>
                    <ClubCrest src={player.club_crest_url} club={player.club_name} size={22} />
                  </div>
                </div>

                <div className={styles.playerName}>
                  <strong>{player.name}</strong>
                  <span className={styles.playerClub}>{player.club_name}</span>
                </div>

                <span>{player.position}</span>

                <span>{formatearValor(player.market_value)}</span>

                <button
                  className={styles.offerButton}
                  onClick={() => openBidDialog(player)}
                >
                  Hacer oferta
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* OFERTAS ENTRE USUARIOS */}
      <section className={styles.userOffers}>
        <h2>Ofertas entre usuarios</h2>

        {(offers.received.length > 0 || offers.sent.length > 0) ? (
          <>
            {offers.received.length > 0 && (
              <div>
                <h3>Recibidas</h3>
                <div className={styles.marketList}>
                  {offers.received.map((of) => (
                    <div key={of.id} className={styles.marketRow}>
                      <div className={styles.clubBadge}>🛡️</div>
                      <strong>{of.player_name} ({of.player_position})</strong>
                      <span>De: {of.from_team}</span>
                      <span>Valor: {of.offered_cash > 0 ? formatearValor(of.offered_cash) : "—"}</span>
                      <div style={{display: 'flex', gap: '8px'}}>
                        <button
                          className={styles.offerButton}
                          style={{background: '#43a047'}}
                          onClick={() => handleOfferResponse(of.id, "accept")}
                          disabled={of.status !== 'pending'}
                        >
                          Aceptar
                        </button>
                        <button
                          className={styles.offerButton}
                          style={{background: '#c62828'}}
                          onClick={() => handleOfferResponse(of.id, "reject")}
                          disabled={of.status !== 'pending'}
                        >
                          Rechazar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {offers.sent.length > 0 && (
              <div>
                <h3>Enviadas</h3>
                <div className={styles.marketList}>
                  {offers.sent.map((of) => (
                    <div key={of.id} className={styles.marketRow}>
                      <div className={styles.clubBadge}>🛡️</div>
                      <strong>{of.player_name} ({of.player_position})</strong>
                      <span>A: {of.to_team}</span>
                      <span>Estado: {of.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className={styles.emptyBox}>
            Aquí aparecerán las ofertas entre managers.
          </div>
        )}
      </section>

      {/* MI ACTIVIDAD: PUJAS DE HOY */}
      <section className={styles.activity}>
        <h2>Mi actividad</h2>
        {myBids.length === 0 ? (
          <div className={styles.emptyBox}>
            Todavía no has pujado por ningún jugador hoy. Pulsa «Hacer oferta» en el
            mercado y tu puja aparecerá aquí.
          </div>
        ) : (
          <div className={styles.marketList}>
            {myBids.map((bid) => (
              <div key={bid.id} className={styles.myBidRow}>
                <div className={styles.playerMedia}>
                  <PlayerPhoto src={bid.photo_url} name={bid.name} size={48} />
                  <div className={styles.crestChip}>
                    <ClubCrest src={bid.club_crest_url} club={bid.club_name} size={22} />
                  </div>
                </div>
                <div className={styles.playerName}>
                  <strong>{bid.name}</strong>
                  <span className={styles.playerClub}>{bid.club_name}</span>
                </div>
                <span>{bid.position}</span>
                <span>{formatearValor(bid.amount)}</span>
                <div className={styles.bidActions}>
                  <span className={bid.is_winning ? styles.bidLeader : styles.bidStatus}>
                    {new Date(bid.created_at).toLocaleTimeString("es-ES", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {bid.is_winning ? " · LÍDER" : ""}
                  </span>
                  <div className={styles.bidActionButtons}>
                    <button className={styles.modifyButton} onClick={() => openModifyBid(bid)}>
                      Modificar
                    </button>
                    <button className={styles.cancelButton} onClick={() => handleCancelBid(bid)}>
                      Cancelar
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* VENTANA: HACER OFERTA (portal -> se pinta en el fondo, siempre centrada) */}
      {bidDialogOpen && bidPlayer && budget &&
        createPortal(
          <div
            className={styles.modalOverlay}
            role="dialog"
            aria-modal="true"
            aria-label="Hacer oferta"
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(20, 45, 21, 0.55)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px",
              zIndex: 9999,
            }}
            onClick={closeBidDialog}
          >
            <div
              className={styles.modalCard}
              style={{
                width: "100%",
                maxWidth: "440px",
                background: "#ffffff",
                borderRadius: "24px",
                padding: "26px",
                boxShadow: "0 24px 60px rgba(0,0,0,0.3)",
                display: "flex",
                flexDirection: "column",
                gap: "18px",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.modalHeader}>
              <div>
                <h3 className={styles.modalTitle}>Hacer oferta</h3>
                <p className={styles.modalSubtitle}>
                  {bidPlayer.name} · {bidPlayer.position}
                  {bidPlayer.club_name ? ` · ${bidPlayer.club_name}` : ""}
                </p>
              </div>
              <button
                type="button"
                className={styles.modalClose}
                onClick={closeBidDialog}
                aria-label="Cerrar"
              >
                ✕
              </button>
            </div>

            {budget.disponible_para_pujas < bidPlayer.market_value ? (
              <div className={styles.modalWarning}>
                No te llega el presupuesto para este jugador.
                <br />
                Necesitas al menos <b>{formatearValor(bidPlayer.market_value)}</b> y tienes{" "}
                <b>{formatearValor(budget.disponible_para_pujas)}</b>.
              </div>
            ) : (
              <>
                <div className={styles.modalField}>
                  <label htmlFor="bidAmount">Tu oferta (€)</label>
                  <input
                    id="bidAmount"
                    type="number"
                    min={bidPlayer.market_value}
                    max={budget.disponible_para_pujas}
                    step={100000}
                    value={bidAmount}
                    onChange={(e) => setBidAmount(e.target.value)}
                    autoFocus
                  />
                  <div className={styles.modalRange}>
                    <span>
                      Mín: <b>{formatearValor(bidPlayer.market_value)}</b>
                    </span>
                    <span>
                      Máx: <b>{formatearValor(budget.disponible_para_pujas)}</b>
                    </span>
                  </div>
                </div>

                {bidError && <p className={styles.error}>{bidError}</p>}
              </>
            )}

            <div className={styles.modalActions}>
              <button type="button" className={styles.btnCancel} onClick={closeBidDialog}>
                Cancelar
              </button>
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={confirmBid}
                disabled={!bidIsValid}
              >
                Enviar oferta
              </button>
            </div>
          </div>
          </div>,
          document.body
        )}

    </main>
  );
}