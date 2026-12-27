import { testDemos } from '../quantum-mechanics/demoHarness';
import { HiddenTonesDemo } from '@/components/DiffEquations/Kicks/HiddenTonesDemo';
import { MovePolesDemo } from '@/components/DiffEquations/Kicks/MovePolesDemo';
import { TapAndDrawDemo } from '@/components/DiffEquations/Kicks/TapAndDrawDemo';
import { AiryDemo } from '@/components/DiffEquations/Series/AiryDemo';
import { HangingChainDemo } from '@/components/DiffEquations/Series/HangingChainDemo';
import { SeriesReachDemo } from '@/components/DiffEquations/Series/SeriesReachDemo';
import { CannonDemo } from '@/components/DiffEquations/Targets/CannonDemo';
import { DialTheNoteDemo } from '@/components/DiffEquations/Targets/DialTheNoteDemo';
import { RulerDemo } from '@/components/DiffEquations/Targets/RulerDemo';

testDemos('Differential equations, part 7', { TapAndDrawDemo, MovePolesDemo, HiddenTonesDemo, SeriesReachDemo, AiryDemo, HangingChainDemo, CannonDemo, RulerDemo, DialTheNoteDemo });
