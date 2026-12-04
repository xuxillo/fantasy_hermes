import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import PlayerCard from './PlayerCard';

const mockProps = {
  name: 'Vinicius Jr',
  position: 'DEL',
  points: 156,
  value: 45000000,
  onClose: jest.fn(),
};

describe('PlayerCard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders player name, position, value and points', () => {
    render(<PlayerCard {...mockProps} />);

    expect(screen.getByText('Vinicius Jr')).toBeInTheDocument();
    expect(screen.getByText('DEL')).toBeInTheDocument();
    expect(screen.getByText('45000000 €')).toBeInTheDocument();
    expect(screen.getByText('156 puntos')).toBeInTheDocument();
  });

  it('renders close button and calls onClose when clicked', () => {
    render(<PlayerCard {...mockProps} />);

    const closeBtn = screen.getByRole('button', { name: /✕/i });
    expect(closeBtn).toBeInTheDocument();

    fireEvent.click(closeBtn);
    expect(mockProps.onClose).toHaveBeenCalledTimes(1);
  });

  it('renders market info section with contract details', () => {
    render(<PlayerCard {...mockProps} />);

    expect(screen.getByText('Situación')).toBeInTheDocument();
    expect(screen.getByText('🏠 Propietario: Tú')).toBeInTheDocument();
    expect(screen.getByText('📄 Contrato: 8 jornadas')).toBeInTheDocument();
    expect(screen.getByText('Hacer oferta')).toBeInTheDocument();
  });

  it('renders player status section', () => {
    render(<PlayerCard {...mockProps} />);

    expect(screen.getByText('Información del jugador')).toBeInTheDocument();
    expect(screen.getByText('🟢 Posible titular')).toBeInTheDocument();
    expect(screen.getByText('🥅 Posible lanzador de penaltis')).toBeInTheDocument();
    expect(screen.getByText('🎯 Posible lanzador de faltas')).toBeInTheDocument();
    expect(screen.getByText('🚩 Posible lanzador de córners')).toBeInTheDocument();
  });

  it('renders performance and value evolution charts', () => {
    render(<PlayerCard {...mockProps} />);

    expect(screen.getByText('Evolución del valor')).toBeInTheDocument();
  });
});