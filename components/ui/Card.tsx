"use client";

import React from 'react';
import { motion } from 'framer-motion';
import styles from './Card.module.css';
import Image from 'next/image';

interface CardProps {
  title: string;
  description?: string;
  imageUrl?: string;
  price?: string;
  footerContent?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  isLarge?: boolean; // Support for bento grid spanning
}

export function Card({
  title,
  description,
  imageUrl,
  price,
  footerContent,
  children,
  className = '',
  isLarge = false
}: CardProps) {
  return (
    <motion.div 
      whileHover={{ y: -4, scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className={`${styles.card} ${isLarge ? styles.largeCard : ''} ${className}`}
    >
      {imageUrl && (
        <div className={styles.imageContainer}>
          <Image 
            src={imageUrl} 
            alt={title} 
            fill 
            className={styles.image}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        </div>
      )}
      <div className={styles.content}>
        <h3 className={styles.title}>{title}</h3>
        {description && <p className={styles.description}>{description}</p>}
        {children}
        
        {(price || footerContent) && (
          <div className={styles.footer}>
            {price && <span className={styles.price}>{price}</span>}
            {footerContent}
          </div>
        )}
      </div>
    </motion.div>
  );
}
