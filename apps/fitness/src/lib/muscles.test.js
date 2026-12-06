import { describe, it, expect } from 'vitest';
import {
  CATALOGUE, FOCUSES, MUSCLES, cycleMuscle, exercisesForFocus, inferMuscles, matchesFocus, muscleInfo, suggestionsForFocus, workoutMuscles,
} from './muscles';

describe('inferMuscles', () => {
  it('guesses common lifts from the name', () => {
    expect(inferMuscles('Lat pulldown').primary).toEqual(['lats']);
    expect(inferMuscles('Barbell bench press').primary).toEqual(['chest']);
    expect(inferMuscles('Seated cable row').primary).toContain('midback');
    expect(inferMuscles('Face pull').primary).toEqual(['reardelts']);
    expect(inferMuscles('Dumbbell curl').primary).toEqual(['biceps']);
    expect(inferMuscles('Bulgarian split squat').primary).toEqual(['quads']);
    expect(inferMuscles('Trap Deadlift').primary).toEqual(expect.arrayContaining(['hamstrings', 'glutes']));
  });
  it('tells similar names apart', () => {
    expect(inferMuscles('Leg curl').primary).toEqual(['hamstrings']);
    expect(inferMuscles('Seated dumbbell curl').primary).toEqual(['biceps']);
    expect(inferMuscles('Side plank').primary).toEqual(['obliques']);
    expect(inferMuscles('Plank').primary).toEqual(['abs']);
    expect(inferMuscles('Overhead triceps extension').primary).toEqual(['triceps']);
    expect(inferMuscles('Seated/Standing Overhead Press').primary).toEqual(['shoulders']);
    expect(inferMuscles('Push Ups').primary).toEqual(['chest']);
  });
  it('reads names that carry a prescription', () => {
    expect(inferMuscles('Lat pulldown: 4 x 8 (about 45 kg)').primary).toEqual(['lats']);
  });
  it('leaves stretches and unknown drills untagged', () => {
    expect(inferMuscles('Hamstring stretch')).toBeNull();
    expect(inferMuscles('Technique')).toBeNull();
    expect(muscleInfo({ name: 'Technique' })).toEqual({ primary: [], secondary: [] });
  });
});

describe('muscleInfo / cycleMuscle', () => {
  it('prefers tags saved on the entry over the guess', () => {
    expect(muscleInfo({ name: 'Lat pulldown', muscles: { primary: ['biceps'], secondary: [] } }).primary).toEqual(['biceps']);
  });
  it('cycles a muscle through main, helper and off', () => {
    let info = { primary: [], secondary: [] };
    info = cycleMuscle(info, 'chest'); expect(info).toEqual({ primary: ['chest'], secondary: [] });
    info = cycleMuscle(info, 'chest'); expect(info).toEqual({ primary: [], secondary: ['chest'] });
    info = cycleMuscle(info, 'chest'); expect(info).toEqual({ primary: [], secondary: [] });
  });
});

describe('targets', () => {
  const library = [
    { id: 1, name: 'Lat pulldown', type: 'weight' },
    { id: 2, name: 'Face pull', type: 'weight' },
    { id: 3, name: 'Barbell bench press', type: 'weight' },
    { id: 4, name: 'Bulgarian split squat', type: 'weight' },
    { id: 5, name: 'Easy run', type: 'cardio' },
    { id: 6, name: 'Technique', type: 'weight' },
  ];
  it('lists the pull exercises for a pull day, and not push or legs', () => {
    expect(exercisesForFocus(library, 'pull').map(e => e.name).sort()).toEqual(['Face pull', 'Lat pulldown']);
    expect(exercisesForFocus(library, 'chest').map(e => e.name)).toEqual(['Barbell bench press']);
    expect(exercisesForFocus(library, 'legs').map(e => e.name)).toEqual(['Bulgarian split squat']);
  });
  it('matches on main muscles only', () => {
    expect(matchesFocus({ primary: ['biceps'], secondary: ['chest'] }, 'chest')).toBe(false);
    expect(matchesFocus({ primary: ['chest'], secondary: [] }, 'push')).toBe(true);
  });
  it('suggests catalogue drills the library lacks, never duplicates', () => {
    const names = suggestionsForFocus(library, 'pull').map(x => x.name);
    expect(names).toContain('Pull-up');
    expect(names).not.toContain('Lat pulldown');
    expect(suggestionsForFocus(library, 'chest').map(x => x.name)).toContain('Cable fly');
  });
  it('totals how a workout loads each muscle', () => {
    const load = workoutMuscles([{ name: 'Lat pulldown' }, { name: 'Face pull' }, { name: 'Barbell bench press' }], library);
    expect(load.lats).toEqual({ primary: 1, secondary: 0 });
    expect(load.chest.primary).toBe(1);
    expect(load.midback.secondary).toBeGreaterThan(0);
  });
});

describe('data', () => {
  it('only uses known muscles and has something for every target', () => {
    const ids = new Set(MUSCLES.map(x => x.id));
    CATALOGUE.forEach(x => [...x.muscles.primary, ...x.muscles.secondary].forEach(id => expect(ids.has(id)).toBe(true)));
    FOCUSES.forEach(f => {
      f.muscles.forEach(id => expect(ids.has(id)).toBe(true));
      expect(suggestionsForFocus([], f.id).length).toBeGreaterThan(0);
    });
  });
});
