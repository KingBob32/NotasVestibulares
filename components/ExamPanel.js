'use client';

import GenericExamPanel from './GenericExamPanel';
import PasesPanel from './PasesPanel';
import PismPanel from './PismPanel';
import SeriadoPanel from './SeriadoPanel';

export default function ExamPanel(props) {
  if (props.config.id === 'pism') {
    return <PismPanel {...props} />;
  }

  if (props.config.id === 'pases') {
    return <PasesPanel {...props} />;
  }

  if (props.config.id === 'seriado') {
    return <SeriadoPanel {...props} />;
  }

  return <GenericExamPanel {...props} />;
}
