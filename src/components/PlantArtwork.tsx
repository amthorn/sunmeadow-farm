import React, { useMemo } from 'react';
import {
  getAnimalSpriteUrl,
  getBarnSpriteUrl,
  getChemicalSpriteUrl,
  getFeedSpriteUrl,
  getMimiPortraitUrl,
  getMimiSpriteUrl,
  getPlantSpriteUrl,
  MimiMood,
} from '../game/pixelSprites';

interface PlantArtworkProps {
  seedId: string;
  stage?: 'seed' | 'sprout' | 'growing' | 'mature' | 'withered';
  size?: number;
  className?: string;
}

export const PlantArtwork: React.FC<PlantArtworkProps> = ({
  seedId,
  stage = 'mature',
  size = 56,
  className = '',
}) => {
  const src = useMemo(() => getPlantSpriteUrl(seedId, stage), [seedId, stage]);

  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      draggable={false}
      aria-hidden="true"
      className={`pixel-sprite ${className}`}
      style={{ width: size, height: size }}
    />
  );
};

export const ChemicalArtwork: React.FC<{ chemicalId: string; size?: number }> = ({
  chemicalId,
  size = 42,
}) => {
  const src = useMemo(() => getChemicalSpriteUrl(chemicalId), [chemicalId]);

  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      draggable={false}
      aria-hidden="true"
      className="pixel-sprite"
      style={{ width: size, height: size }}
    />
  );
};

export const FeedArtwork: React.FC<{ feedId: string; size?: number }> = ({
  feedId,
  size = 42,
}) => {
  const src = useMemo(() => getFeedSpriteUrl(feedId), [feedId]);

  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      draggable={false}
      aria-hidden="true"
      className="pixel-sprite"
      style={{ width: size, height: size }}
    />
  );
};

export const BarnArtwork: React.FC<{ barnId: string; size?: number; className?: string }> = ({
  barnId,
  size = 56,
  className = '',
}) => {
  const src = useMemo(() => getBarnSpriteUrl(barnId), [barnId]);

  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      draggable={false}
      aria-hidden="true"
      className={`pixel-sprite ${className}`}
      style={{ width: size, height: size }}
    />
  );
};

export const AnimalArtwork: React.FC<{
  animalId: string;
  stage?: 'baby' | 'growing' | 'mature';
  size?: number;
  className?: string;
}> = ({ animalId, stage = 'mature', size = 56, className = '' }) => {
  const src = useMemo(() => getAnimalSpriteUrl(animalId, stage), [animalId, stage]);

  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      draggable={false}
      aria-hidden="true"
      className={`pixel-sprite ${className}`}
      style={{ width: size, height: size }}
    />
  );
};

export const MimiArtwork: React.FC<{
  variant?: 'full' | 'portrait';
  mood?: MimiMood;
  size?: number;
  className?: string;
  alt?: string;
}> = ({ variant = 'portrait', mood = 'happy', size = 48, className = '', alt = '' }) => {
  const src = useMemo(
    () => (variant === 'full' ? getMimiSpriteUrl(mood) : getMimiPortraitUrl(mood)),
    [variant, mood]
  );

  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      draggable={false}
      aria-hidden={alt === '' ? true : undefined}
      className={`pixel-sprite mimi-sprite ${className}`}
      style={{ width: size, height: size }}
    />
  );
};
