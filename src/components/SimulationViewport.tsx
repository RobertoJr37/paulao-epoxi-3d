import React from 'react';

export interface SimulationViewportProps {
  mountRef: React.RefObject<HTMLDivElement | null>;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Viewport 3D do Epoxi Pro 3D.
 * Renderiza o canvas WebGL com acabamento limpo e sem retículo/ponto de mira central em 1ª pessoa.
 */
export const SimulationViewport: React.FC<SimulationViewportProps> = ({
  mountRef,
  className = 'w-full h-full cursor-grab active:cursor-grabbing',
  children,
}) => {
  return (
    <div
      ref={mountRef}
      data-testid="simulation-viewport"
      data-dpr="1,2"
      data-gl-antialias="true"
      data-gl-power-preference="high-performance"
      className={className}
    >
      {children}
    </div>
  );
};
