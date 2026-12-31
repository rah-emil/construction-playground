import { GLOSSARY } from '@/education'
import { TheoryRenderer } from './markdown'

/** One renderer: building the glossary patterns is the slow part. */
export const theoryRenderer = new TheoryRenderer(GLOSSARY)
