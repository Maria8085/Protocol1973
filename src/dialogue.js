// В сценарии хранится шаблон. В журнал и субтитры попадает одна и та же реплика.
export function withCallSign(message, agent) {
  return message.replaceAll('{позывной}', () => agent);
}

export function agentName(callSign) {
  return `Агент ${callSign}`;
}

export function speakerName({ agent, player, channel }) {
  if (channel === 'Связь объекта') return agent;
  return !player && agent === 'Система' ? agent : agentName(agent);
}

// Подсказки и ответы на действия игрока могут также выводиться как короткий статус.
export function toPlayer(message) {
  return 'Агент {позывной}, ' + message[0].toLowerCase() + message.slice(1);
}
