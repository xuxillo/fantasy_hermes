"use client";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { useState } from "react";
import styles from "./CampoFutbol.module.css";
import JugadorCampo from "../JugadorCampo/JugadorCampo";
import type { Player, Formation, PitchPosition } from "@/types";

type CampoFutbolProps = {
  starters: Player[];
  formation: Formation;
  /** Titular seleccionado como origen de un cambio entre zonas. */
  selectedId?: string;
  /** Jugadores iluminados como destino válido del cambio (Canon M343). */
  swapTargetIds?: Set<string>;
  /** true mientras hay un cambio en curso (atenúa el resto de fichas). */
  swapActive?: boolean;
  onPickStarter?: (player: Player, slotIndex: number) => void;
  onFormationChange?: (newPositions: PitchPosition[]) => void;
  isEditing?: boolean;
};

/**
 * Las formaciones se definen en un campo VERTICAL (canon §3): origen en la
 * esquina superior izquierda y el portero abajo (y ≈ 92). El campo que se
 * dibuja es HORIZONTAL (16:9), así que al renderizar rotamos el once 90°
 * en sentido horario: el portero queda a la IZQUIERDA y los delanteros a
 * la DERECHA (nuevo X = 100 − Y, nuevo Y = X).
 */
const rotar90 = (x: number, y: number) => ({ x: 100 - y, y: x });
/** Inversa de rotar90: de posición en pantalla a coordenada de formación. */
const desrotar90 = (x: number, y: number) => ({ x: y, y: 100 - x });

// Caja segura en pantalla tras la rotación 90° (y_pantalla = x_formación,
// x_pantalla = 100 − y_formación). El campo visible (trapecio dentro de la
// imagen 16:9) ocupa y ≈ 11–81% y laterales x ≈ 3.5–96.5%, con barras
// negras fuera de eso. Mantener los centros de las tarjetas dentro de
// esta caja impide que ninguna se salga del campo (ver formaciones.ts,
// "CAJA SEGURA").
const PANTALLA_X_MIN = 10;
const PANTALLA_X_MAX = 90;
const PANTALLA_Y_MIN = 19;
const PANTALLA_Y_MAX = 73;

function clamp(x: number, min: number, max: number) {
  return Math.min(max, Math.max(min, x));
}

export default function CampoFutbol({
  starters,
  formation,
  selectedId,
  swapTargetIds,
  swapActive = false,
  onPickStarter,
  onFormationChange,
  isEditing = false,
}: CampoFutbolProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: (event) => {
        const target = event.target as HTMLElement;
        if (!target) return { x: 0, y: 0 };
        const rect = target.getBoundingClientRect();
        // Keyboard events don't have clientX/clientY, return center of element
        return {
          x: rect.width / 2,
          y: rect.height / 2,
        };
      },
    })
  );

  const [dragPositions, setDragPositions] = useState<Record<string, { x: number; y: number }>>({});

  // Los slots se emparejan por ÍNDICE con los titulares: positions[i] -> starters[i]
  const indexDeJugador = (playerId: string) => starters.findIndex((p) => p.id === playerId);

  const handleDragStart = (event: any) => {
    const { active } = event;
    const playerId = active?.id;
    if (!playerId) return;
    const player = starters.find((p) => p.id === playerId);
    if (!player) return;
    const pos = formation.positions[indexDeJugador(playerId)];
    if (pos) {
      // Guardamos la posición en ESPACIO DE PANTALLA (rotada 90°),
      // acotada a la caja segura para que la tarjeta no salga del campo.
      const rotado = rotar90(pos.x, pos.y);
      setDragPositions(prev => ({
        ...prev,
        [playerId]: {
          x: clamp(rotado.x, PANTALLA_X_MIN, PANTALLA_X_MAX),
          y: clamp(rotado.y, PANTALLA_Y_MIN, PANTALLA_Y_MAX),
        },
      }));
    }
  };

  const handleDragMove = (event: any) => {
    const { active, delta } = event;
    const playerId = active?.id;
    if (playerId && dragPositions[playerId]) {
      setDragPositions(prev => ({
        ...prev,
        [playerId]: {
          x: clamp(dragPositions[playerId].x + delta.x / 10, PANTALLA_X_MIN, PANTALLA_X_MAX),
          y: clamp(dragPositions[playerId].y + delta.y / 10, PANTALLA_Y_MIN, PANTALLA_Y_MAX),
        },
      }));
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    const playerId = active?.id;

    if (playerId && over && playerId !== over.id) {
      // Swap players in the starters array
      const oldIndex = indexDeJugador(String(playerId));
      const newIndex = indexDeJugador(String(over.id));

      if (oldIndex !== -1 && newIndex !== -1) {
        const newStarters = [...starters];
        [newStarters[oldIndex], newStarters[newIndex]] = [newStarters[newIndex], newStarters[oldIndex]];
        // El slot al que llega el jugador arrastrado recibe su posición final
        // (des-rotada para volver al sistema vertical de las formaciones)
        const finalScreen = dragPositions[playerId];
        const newPositions = formation.positions.map((pos, idx) =>
          idx === newIndex && finalScreen
            ? { ...pos, ...desrotar90(finalScreen.x, finalScreen.y) }
            : { ...pos }
        );
        onFormationChange?.(newPositions);
      }
    }
    setDragPositions({});
  };

  // Merge formation positions with drag positions
  // (las formaciones se rotan 90° para el campo horizontal; el arrastre
  // ya vive en espacio de pantalla)
  const displayPositions = formation.positions.map((pos, index) => {
    const player = starters[index];
    if (!player) return null;
    const dragPos = dragPositions[player.id];
    const rotated = rotar90(pos.x, pos.y);
    // Clamping también en render: protege posiciones antiguas guardadas
    // fuera de la caja segura (antes el drag permitía 0–100%).
    const x = clamp(dragPos?.x ?? rotated.x, PANTALLA_X_MIN, PANTALLA_X_MAX);
    const y = clamp(dragPos?.y ?? rotated.y, PANTALLA_Y_MIN, PANTALLA_Y_MAX);
    return {
      ...pos,
      x,
      y,
    };
  }).filter((p): p is typeof p & { x: number; y: number; role: string } => p !== null);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
    >
      <div className={styles.pitch}>
        <img
          src="/campo-futbol.png"
          alt="Campo de fútbol"
          className={styles.pitchImage}
        />

        <div className={styles.playersArea}>
          {displayPositions.map((pos, index) => {
            const player = starters[index];
            if (!player) return null;

            return (
              <div key={player.id} className={styles.positionSlot} style={{ left: `${pos.x}%`, top: `${pos.y}%` }}>
                <JugadorCampo
                  player={player}
                  isSelected={player.id === selectedId}
                  isDragging={isEditing}
                  isSwapTarget={swapTargetIds?.has(player.id) ?? false}
                  isDimmed={swapActive && player.id !== selectedId && !(swapTargetIds?.has(player.id) ?? false)}
                  onClick={() => onPickStarter?.(player, index)}
                />
              </div>
            );
          })}
        </div>
      </div>
    </DndContext>
  );
}