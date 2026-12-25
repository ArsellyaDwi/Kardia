import { useState } from 'react';
import type { OrganId } from '../scene/organsData';
import { useOrganThumbnails } from '../scene/organThumbnails';
import { OrganArtIcon } from './OrganArtIcons';
import realisticHeartImg from '../assets/images/dock_icon_organ_1798200339704.jpg';

interface OrganRealisticIconProps {
  id: OrganId;
  className?: string;
  fullBleed?: boolean;
  alt?: string;
}

export function OrganRealisticIcon({
  id,
  className = 'h-12 w-12',
  fullBleed = true,
  alt = '',
}: OrganRealisticIconProps) {
  const thumbnails = useOrganThumbnails();
  const [imgFailed, setImgFailed] = useState(false);

  if (id === 'heart' && !imgFailed) {
    return (
      <img
        src={realisticHeartImg}
        alt={alt || 'Jantung 3D'}
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => setImgFailed(true)}
        className={`${className} ${
          fullBleed ? 'h-full w-full scale-[1.18] object-cover' : 'object-contain'
        }`}
      />
    );
  }

  const snap = thumbnails[id];
  if (snap && !imgFailed) {
    return (
      <img
        src={snap}
        alt={alt}
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => setImgFailed(true)}
        className={`${className} scale-[1.08] object-contain drop-shadow-[0_4px_8px_rgba(6,18,32,0.34)] transition-opacity duration-300`}
      />
    );
  }

  return (
    <OrganArtIcon
      id={id}
      className={`${className} drop-shadow-[0_3px_5px_rgba(8,22,42,0.28)]`}
    />
  );
}
