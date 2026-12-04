"use client";
import { useEffect, useState } from "react";
import styles from "./page.module.css";
import MainNavigation from "@/components/MainNavigation/MainNavigation";
import PlayerCard from "@/components/PlayerCard/PlayerCard";
import PlayerPhoto from "@/components/media/PlayerPhoto";
import ClubCrest from "@/components/media/ClubCrest";
import CampoFutbol from "@/components/PaginaEquipo/11_Titular/CampoFutbol/CampoFutbol";
import { getSquad, getMatchdaySquad, updateMatchdaySquad, type SquadPlayer, type MatchdaySquad, type MatchdayLineup } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { FORMACIONES, type Formation } from "@/components/PaginaEquipo/11_Titular/formaciones";
import type { Player as PlayerType, PositionCode, PlayerRole } from "@/types";

const DEFAULT_MATCHDAY = 1;

/** Zona de la pantalla donde está un jugador (gestión de la convocatoria). */
type Zone = "once" | "bench" | "stands";

/** Jugador elegido como origen de un cambio entre zonas. */
type SwapSource = { zone: Zone; playerId: string; index: number };

const formatearValor = (v: number) => `${(v / 1_000_000).toFixed(2).replace(".", ",")} M€`;

function mapSquadPlayer(sp: SquadPlayer): PlayerType {
  return {
    id: String(sp.player_id),
    name: sp.name || sp.short_name || "Jugador",
    position: sp.position as PositionCode,
    role: (sp.role || "") as PlayerRole,
    club: sp.club_name || "",
    value: sp.market_value,
    points: 0, // TODO: fetch from matchday results
    photoUrl: sp.photo_url || undefined,
    shieldUrl: sp.club_crest_url || undefined,
    contractWeeks: sp.contract_weeks,
  };
}

function mapLineupPlayer(lp: MatchdayLineup): PlayerType {
  return {
    id: String(lp.player_id),
    name: lp.name || lp.short_name || "Jugador",
    position: lp.position as PositionCode,
    role: (lp.role || "") as PlayerRole,
    club: lp.club_name || "",
    value: lp.market_value,
    points: 0,
    photoUrl: lp.photo_url || undefined,
    shieldUrl: lp.club_crest_url || undefined,
    contractWeeks: lp.contract_weeks ?? undefined,
  };
}

/** Estado breve por jugador (Canon §9 Equipo). */
const STATUS_LABELS: Record<NonNullable<PlayerType["status"]>, string> = {
  TitularConfirmado: "Confirmado",
  TitularPosible: "Convocado",
  Suplente: "Suplente",
  NoConvocado: "No convocado",
};

export default function EquipoPage() {
  const { leagueId, user, loading: authLoading } = useAuth();
  // Plantilla completa (los 25, sin duplicar en convocados/grada)
  const [allSquad, setAllSquad] = useState<PlayerType[]>([]);
  const [matchdaySquad, setMatchdaySquad] = useState<MatchdaySquad | null>(null);
  const [formation, setFormation] = useState<Formation>(FORMACIONES["4-4-2"]);
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerType | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPitch, setShowPitch] = useState(true);
  /** Convocatoria cruda del backend: sirve para reconstruir la ficha de los
      jugadores que entran a la convocatoria desde la grada. */
  const [rawSquad, setRawSquad] = useState<SquadPlayer[]>([]);
  /** Jugador elegido para hacer un cambio entre once / banquillo / grada. */
  const [swapSource, setSwapSource] = useState<SwapSource | null>(null);

  // Jornada actual de la liga (la que manda el backend)
  const currentMatchday = user?.current_matchday ?? DEFAULT_MATCHDAY;

  useEffect(() => {
    if (authLoading) return;
    if (!leagueId) {
      setLoading(false);
      return;
    }
    Promise.all([getSquad(leagueId), getMatchdaySquad(leagueId, currentMatchday)])
      .then(([sq, ms]) => {
        // Estado breve de la plantilla según convocatoria (Canon §9 Equipo)
        const statusOf: Record<string, PlayerType["status"]> = {};
        (ms?.lineup ?? []).forEach((lp) => {
          statusOf[String(lp.player_id)] = lp.is_starter
            ? lp.titular_confirmado === 1 ? "TitularConfirmado" : "TitularPosible"
            : "Suplente";
        });
        setAllSquad(sq.map((sp) => ({
          ...mapSquadPlayer(sp),
          status: statusOf[String(sp.player_id)] ?? "NoConvocado",
        })));
        setRawSquad(sq);
        setMatchdaySquad(ms);
        setSwapSource(null);
        if (ms && FORMACIONES[ms.formation]) {
          setFormation(FORMACIONES[ms.formation]);
        }
      })
      .catch((e) => console.error("Equipo load error:", e))
      .finally(() => setLoading(false));
  }, [authLoading, leagueId, currentMatchday]);

  const handleFormationChange = (newFormation: Formation) => {
    setFormation(newFormation);
    setSwapSource(null);
    if (!matchdaySquad) return;
    const newLineup = autoAdjustLineup(matchdaySquad.lineup, newFormation);
    const captainId = matchdaySquad.captain_player_id ?? newLineup.find(p => p.is_starter)?.player_id ?? 0;
    saveLineup(newLineup, newFormation, captainId);
  };

  const handlePitchPositionsChange = (newPositions: { role: string; x: number; y: number }[]) => {
    // Update the formation with new positions from drag & drop
    setFormation(prev => ({
      ...prev,
      positions: newPositions as Formation["positions"]
    }));
  };

  const handleCaptainChange = (playerId: string) => {
    if (!matchdaySquad) return;
    const newLineup = matchdaySquad.lineup.map((p) => ({ ...p, is_captain: String(p.player_id) === playerId }));
    saveLineup(newLineup, formation, Number(playerId));
  };

  const saveLineup = async (lineup: MatchdayLineup[], newFormation: Formation, captainId: number) => {
    setSaving(true);
    try {
      await updateMatchdaySquad(leagueId as number, currentMatchday, {
        formation: newFormation.name,
        lineup: lineup.map((p) => ({
          player_id: p.player_id,
          position_slot: p.position_slot,
          is_starter: p.is_starter,
          slot_order: p.slot_order,
        })),
        captain_id: captainId,
      });
      setMatchdaySquad((prev) => prev ? { ...prev, formation: newFormation.name, captain_player_id: captainId, lineup } : null);
    } catch (e) {
      console.error("Save lineup error:", e);
      alert("Error al guardar la alineación");
    } finally {
      setSaving(false);
    }
  };

  const autoAdjustLineup = (currentLineup: MatchdayLineup[], newFormation: Formation): MatchdayLineup[] => {
    const starters = currentLineup.filter((p) => p.is_starter);
    const bench = currentLineup.filter((p) => !p.is_starter);
    const needed = newFormation.positions.length;
    const newStarters = starters.slice(0, needed);
    const remaining = [...starters.slice(needed), ...bench];
    return [
      ...newStarters.map((p, i) => ({ ...p, position_slot: newFormation.positions[i]?.role || `slot${i}`, slot_order: i })),
      ...remaining.map((p, i) => ({ ...p, position_slot: "BENCH", is_starter: 0, slot_order: needed + i })),
    ];
  };

  const toLineupPlayer = (lp: MatchdayLineup): PlayerType => ({
    ...mapLineupPlayer(lp),
    status: lp.is_starter
      ? lp.titular_confirmado === 1 ? "TitularConfirmado" : "TitularPosible"
      : "Suplente",
    isCaptain: matchdaySquad?.captain_player_id === lp.player_id,
  });
  // El orden dentro de la convocatoria lo manda slot_order: el hueco i del once
  // es formation.positions[i] (los 11 titulares) y después el banquillo.
  const lineupBySlot = matchdaySquad ? [...matchdaySquad.lineup].sort((a, b) => a.slot_order - b.slot_order) : [];
  const starters = lineupBySlot.filter((p) => p.is_starter).map(toLineupPlayer);
  const bench = lineupBySlot.filter((p) => !p.is_starter).map(toLineupPlayer);
  // Grada = jugadores de la plantilla que NO están en la convocatoria
  const calledUpIds = new Set((matchdaySquad?.lineup ?? []).map((p) => String(p.player_id)));
  const standbys = allSquad.filter((p) => !calledUpIds.has(p.id));
  // Plantilla completa (los 25), con su estado recalculado en vivo según la
  // convocatoria actual (Canon §9 Equipo): los cambios no dejan estados viejos.
  const lineupById = new Map((matchdaySquad?.lineup ?? []).map((l) => [String(l.player_id), l]));
  const squadPlayers = allSquad.map((p) => {
    const lp = lineupById.get(p.id);
    return {
      ...p,
      status: !lp
        ? ("NoConvocado" as const)
        : lp.is_starter
          ? lp.titular_confirmado === 1 ? ("TitularConfirmado" as const) : ("TitularPosible" as const)
          : ("Suplente" as const),
    };
  });

  const isCaptain = (id: string) => matchdaySquad?.captain_player_id === Number(id);

  /* ================= Cambios entre once / banquillo / grada ================
     Reglas de la convocatoria (Canon §3 y M343):
     - Al once solo entra un jugador de la MISMA posición general que el hueco:
       al elegir un titular se iluminan los sustitutos de su posición, tanto del
       banquillo como de la grada ("un delantero de grada solo puede entrar por
       delanteros del once").
     - Banquillo <-> grada: sin restricción de posición (cada uno decide su
       banquillo).
     - La convocatoria sigue siendo 18: el saliente se va a la zona del entrante
       (intercambio directo entre zonas).
     - Nota: durante el partido (tras el cierre de la convocatoria) solo pueden
       entrar al once jugadores del banquillo (3 cambios, posición por posición);
       eso lo aplica el motor, no esta pantalla de preparación. */

  const swapSourcePlayer = swapSource
    ? swapSource.zone === "once" ? starters[swapSource.index]
      : swapSource.zone === "bench" ? bench[swapSource.index]
      : standbys[swapSource.index]
    : undefined;

  // Destinos válidos iluminados según el jugador seleccionado (M343).
  const swapTargets: Set<string> = (() => {
    const set = new Set<string>();
    if (!swapSource) return set;
    const src = swapSourcePlayer;
    if (!src) return set;
    if (swapSource.zone === "once") {
      // Sustitutos del hueco: misma posición general, en banquillo y grada
      // (y otros huecos del once con la misma posición)
      starters.forEach((p, i) => { if (i !== swapSource.index && p.position === src.position) set.add(p.id); });
      bench.forEach((p) => { if (p.position === src.position) set.add(p.id); });
      standbys.forEach((p) => { if (p.position === src.position) set.add(p.id); });
    } else if (swapSource.zone === "bench") {
      // Del banquillo se entra al once por posición; a la grada va cualquiera
      starters.forEach((p) => { if (p.position === src.position) set.add(p.id); });
      bench.forEach((p) => { if (p.id !== src.id) set.add(p.id); });
      standbys.forEach((p) => set.add(p.id));
    } else {
      // De la grada: cualquier hueco del banquillo; al once por posición
      bench.forEach((p) => set.add(p.id));
      starters.forEach((p) => { if (p.position === src.position) set.add(p.id); });
    }
    return set;
  })();

  const handleZonePlayerClick = (zone: Zone, player: PlayerType, index: number) => {
    if (saving || !matchdaySquad) return;
    if (!swapSource) {
      setSwapSource({ zone, playerId: player.id, index });
      return;
    }
    // Pulsar de nuevo al mismo jugador cancela la selección
    if (swapSource.zone === zone && swapSource.playerId === player.id) {
      setSwapSource(null);
      return;
    }
    if (swapTargets.has(player.id)) {
      performSwap(swapSource, { zone, playerId: player.id, index });
      return;
    }
    // No es un cambio válido: se selecciona el jugador pulsado como nuevo origen
    setSwapSource({ zone, playerId: player.id, index });
  };


  const performSwap = (src: SwapSource, tgt: SwapSource) => {
    if (!matchdaySquad) return;
    const lineup = matchdaySquad.lineup.map((l) => ({ ...l }));
    const srcEntry = lineup.find((l) => String(l.player_id) === src.playerId) ?? null;
    const tgtEntry = lineup.find((l) => String(l.player_id) === tgt.playerId) ?? null;
    const rawOf = (id: string) => rawSquad.find((sp) => String(sp.player_id) === id);
    // Fila de convocatoria para un jugador que entra desde la grada
    const toEntry = (sp: SquadPlayer, isStarter: number, slotOrder: number, slot: string): MatchdayLineup => ({
      id: 0,
      matchday_squad_id: matchdaySquad.id,
      player_id: sp.player_id,
      position_slot: slot,
      is_starter: isStarter,
      slot_order: slotOrder,
      name: sp.name,
      short_name: sp.short_name,
      position: sp.position,
      role: sp.role,
      club_id: sp.club_id,
      club_name: sp.club_name,
      market_value: sp.market_value,
      photo_url: sp.photo_url,
      club_crest_url: sp.club_crest_url,
      contract_weeks: sp.contract_weeks,
    });
    const roleDeSlot = (slotOrder: number, fallback: string) =>
      (formation.positions[slotOrder]?.role as string) || fallback;

    let newLineup = lineup;

    if (src.zone === "once" && tgt.zone === "once") {
      // Intercambio de huecos entre dos titulares (misma posición)
      const ordenSrc = srcEntry!.slot_order;
      const slotSrc = srcEntry!.position_slot;
      srcEntry!.slot_order = tgtEntry!.slot_order;
      srcEntry!.position_slot = tgtEntry!.position_slot;
      tgtEntry!.slot_order = ordenSrc;
      tgtEntry!.position_slot = slotSrc;
    } else if (src.zone === "once") {
      // El titular sale del once; el entrante (banquillo/grada) hereda su hueco
      const slotOrder = srcEntry!.slot_order;
      const slot = roleDeSlot(slotOrder, srcEntry!.position_slot);
      if (tgt.zone === "bench") {
        const benchOrder = tgtEntry!.slot_order;
        tgtEntry!.is_starter = 1;
        tgtEntry!.slot_order = slotOrder;
        tgtEntry!.position_slot = slot;
        srcEntry!.is_starter = 0;
        srcEntry!.slot_order = benchOrder;
        srcEntry!.position_slot = "BENCH";
      } else {
        const sp = rawOf(tgt.playerId);
        if (sp) newLineup = newLineup.filter((l) => l.player_id !== srcEntry!.player_id).concat(toEntry(sp, 1, slotOrder, slot));
      }
    } else if (tgt.zone === "once") {
      // El entrante (banquillo/grada) ocupa el hueco del titular saliente
      const slotOrder = tgtEntry!.slot_order;
      const slot = roleDeSlot(slotOrder, tgtEntry!.position_slot);
      if (src.zone === "bench") {
        const benchOrder = srcEntry!.slot_order;
        srcEntry!.is_starter = 1;
        srcEntry!.slot_order = slotOrder;
        srcEntry!.position_slot = slot;
        tgtEntry!.is_starter = 0;
        tgtEntry!.slot_order = benchOrder;
        tgtEntry!.position_slot = "BENCH";
      } else {
        const sp = rawOf(src.playerId);
        if (sp) newLineup = newLineup.filter((l) => l.player_id !== tgtEntry!.player_id).concat(toEntry(sp, 1, slotOrder, slot));
      }
    } else if (src.zone === "bench" && tgt.zone === "bench") {
      // Reordenar el banquillo
      const ordenSrc = srcEntry!.slot_order;
      srcEntry!.slot_order = tgtEntry!.slot_order;
      tgtEntry!.slot_order = ordenSrc;
    } else {
      // Banquillo <-> grada: intercambio sin restricción de posición
      if (src.zone === "stands") {
        const sp = rawOf(src.playerId);
        if (sp) newLineup = newLineup.filter((l) => l.player_id !== tgtEntry!.player_id).concat(toEntry(sp, 0, tgtEntry!.slot_order, "BENCH"));
      } else {
        const sp = rawOf(tgt.playerId);
        if (sp) newLineup = newLineup.filter((l) => l.player_id !== srcEntry!.player_id).concat(toEntry(sp, 0, srcEntry!.slot_order, "BENCH"));
      }
    }

    // El capitán debe seguir siendo titular (regla del motor): si el cambio le
    // saca del once, el primer titular pasa a ser el capitán.
    let captainId = matchdaySquad.captain_player_id ?? 0;
    const starterIds = new Set(newLineup.filter((l) => l.is_starter).map((l) => l.player_id));
    if (!starterIds.has(captainId)) {
      const first = newLineup.filter((l) => l.is_starter).sort((a, b) => a.slot_order - b.slot_order)[0];
      captainId = first ? first.player_id : 0;
    }

    setSwapSource(null);
    saveLineup(newLineup, formation, captainId);
  };


  if (loading) return <div className={styles.page}>Cargando equipo...</div>;

  return (
    <main className={styles.page}>

      {/* CABECERA */}
      <header className={styles.header}>
        <h1>Mi Equipo</h1>
        <p>Gestiona tu plantilla y prepara la jornada</p>
      </header>

      <MainNavigation />

      {/* CONTROLES */}
      <section className={styles.controls}>
        <label className={styles.controlField}>
          <span className={styles.controlLabel}>Táctica</span>
          <select value={formation.name} onChange={(e) => handleFormationChange(FORMACIONES[e.target.value])} disabled={saving}>
            {Object.values(FORMACIONES).map((f) => <option key={f.name} value={f.name}>{f.name}</option>)}
          </select>
        </label>
        <label className={styles.controlField}>
          <span className={styles.controlLabel}>Capitán</span>
          <select value={matchdaySquad?.captain_player_id || ""} onChange={(e) => handleCaptainChange(e.target.value)} disabled={saving}>
            <option value="">Sin capitán</option>
            {starters.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        {saving && <span className={styles.saving}>Guardando...</span>}
      </section>

      {/* AVISO DE CAMBIO EN CURSO */}
      {swapSource && swapSourcePlayer && (
        <div className={styles.swapHint}>
          <span>
            <strong>{swapSourcePlayer.name}</strong> ({swapSourcePlayer.position}) · Pulsa un jugador iluminado para hacer el cambio
          </span>
          <button type="button" className={styles.swapCancel} onClick={() => setSwapSource(null)} disabled={saving}>
            Cancelar
          </button>
        </div>
      )}

      {/* ESTADIO PRINCIPAL */}
      <section className={styles.stadiumLayout}>
        <div className={styles.stadium}>
          <CampoFutbol
            starters={starters}
            formation={formation}
            selectedId={swapSource?.playerId}
            swapTargetIds={swapTargets}
            swapActive={swapSource !== null}
            onPickStarter={(p, i) => handleZonePlayerClick("once", p, i)}
            onFormationChange={handlePitchPositionsChange}
            isEditing={true}
          />
        </div>

        {/* GRADAS */}
        <aside className={styles.stands}>
          <h2>Grada</h2>
          <div className={styles.standList}>
            {standbys.map((player, index) => {
              const esOrigen = swapSource?.zone === "stands" && swapSource.playerId === player.id;
              const esTarget = swapTargets.has(player.id);
              const atenuado = swapSource !== null && !esOrigen && !esTarget;
              return (
                <div
                  key={player.id}
                  className={`${styles.standPlayer} ${esOrigen ? styles.zoneSelected : ""} ${esTarget ? styles.zoneTarget : ""} ${atenuado ? styles.zoneDimmed : ""}`.trim()}
                  onClick={() => handleZonePlayerClick("stands", player, index)}
                  title={esTarget ? `Cambiar con ${player.name}` : `${player.name} (${player.position})`}
                >
                  <span className={styles.playerPhotoWrap}>
                    <PlayerPhoto src={player.photoUrl} name={player.name} size={34} />
                    {player.shieldUrl ? (
                      <img src={player.shieldUrl} alt={player.club} className={styles.cornerShield} />
                    ) : null}
                  </span>
                  <span className={styles.standName}>{player.name}</span>
                </div>
              );
            })}
          </div>
        </aside>
      </section>

      {/* BANQUILLO */}
      <section className={styles.bench}>
        <h2>Banquillo</h2>
        <div className={styles.benchList}>
          {bench.map((player, index) => {
            const esOrigen = swapSource?.zone === "bench" && swapSource.playerId === player.id;
            const esTarget = swapTargets.has(player.id);
            const atenuado = swapSource !== null && !esOrigen && !esTarget;
            return (
            <button
              key={player.id}
              className={`${isCaptain(player.id) ? styles.benchCaptain : ""} ${esOrigen ? styles.zoneSelected : ""} ${esTarget ? styles.zoneTarget : ""} ${atenuado ? styles.zoneDimmed : ""}`.trim()}
              onClick={() => handleZonePlayerClick("bench", player, index)}
              disabled={saving}
              title={esTarget ? `Cambiar con ${player.name}` : `${player.name} (${player.position})`}
            >
              <span className={styles.playerPhotoWrap}>
                <PlayerPhoto src={player.photoUrl} name={player.name} size={40} />
                {player.shieldUrl ? (
                  <img src={player.shieldUrl} alt={player.club} className={styles.cornerShield} />
                ) : null}
              </span>
              <span className={styles.benchName}>{player.name}</span>
              <span className={styles.benchPosition}>{player.position}</span>
            </button>
            );
          })}
        </div>
      </section>

      {/* PLANTILLA COMPLETA */}
      <section className={styles.squad}>
        <h2>Plantilla ({squadPlayers.length})</h2>
        <PlayerGroup title="Porteros" players={squadPlayers.filter((p) => p.position === "POR")} onPlayerClick={setSelectedPlayer} />
        <PlayerGroup title="Defensas" players={squadPlayers.filter((p) => p.position === "DEF")} onPlayerClick={setSelectedPlayer} />
        <PlayerGroup title="Centrocampistas" players={squadPlayers.filter((p) => p.position === "MED")} onPlayerClick={setSelectedPlayer} />
        <PlayerGroup title="Delanteros" players={squadPlayers.filter((p) => p.position === "DEL")} onPlayerClick={setSelectedPlayer} />
      </section>

      {selectedPlayer && (
        <PlayerCard
          name={selectedPlayer.name}
          position={selectedPlayer.position}
          points={selectedPlayer.points}
          value={selectedPlayer.value}
          photoUrl={selectedPlayer.photoUrl}
          shieldUrl={selectedPlayer.shieldUrl}
          clubName={selectedPlayer.club}
          onClose={() => setSelectedPlayer(null)}
        />
      )}

    </main>
  );
}

function PlayerGroup({
  title,
  players,
  onPlayerClick,
}: {
  title: string;
  players: PlayerType[];
  onPlayerClick: (player: PlayerType) => void;
}) {
  return (
    <div className={styles.playerGroup}>
      <h3>{title}</h3>
      {players.map((player) => (
        <button key={player.id} className={styles.playerRow} onClick={() => onPlayerClick(player)}>
          <div className={styles.playerMedia}>
            <PlayerPhoto src={player.photoUrl} name={player.name} size={40} />
            <div className={styles.crestChip}>
              <ClubCrest src={player.shieldUrl} club={player.club} size={18} />
            </div>
          </div>
          <strong>{player.name}</strong>
          <span>{player.position}</span>
          <span className={styles.rowStatus}>{player.status ? STATUS_LABELS[player.status] : ""}</span>
          <span>{formatearValor(player.value)}</span>
          <span>{player.points} pts</span>
        </button>
      ))}
    </div>
  );
}