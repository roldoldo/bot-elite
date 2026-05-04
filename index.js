const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ButtonBuilder,
  ActionRowBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ChannelType,
  PermissionsBitField
} = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

// ⚙️ CONFIG
const CATEGORY_ID = '1500374011962593460';
const AVALIADOR_ROLE_ID = '1500373930454552638';
const CANAL_PUBLICO_ID = '1500374239570563132';
const CARGO_APROVADO_ID = '1500373937257840651'; // 👈 NOVO CARGO

client.once('clientReady', () => {
  console.log(`✅ Bot online como ${client.user.tag}`);
});

// 📩 Comando painel
client.on('messageCreate', async (message) => {
  if (message.content === '!painel') {

    const embed = new EmbedBuilder()
      .setTitle('Inscrição para Elite')
      .setDescription(
        'Preencha corretamente.\n\n' +
        '⚠️ **AVISO IMPORTANTE:**\n' +
        '• Caso seja reprovado espere 2 dias para tentar novamente.\n' +
        '• O limite de elites é de 20 pessoas atualmente.\n' +
        '• Aguarde aprovação.'
      );

    const botao = new ButtonBuilder()
      .setCustomId('inscricao')
      .setLabel('Inscrição')
      .setStyle(ButtonStyle.Primary);

    const row = new ActionRowBuilder().addComponents(botao);

    message.channel.send({ embeds: [embed], components: [row] });
  }
});

// 🔘 Interações
client.on('interactionCreate', async (interaction) => {

  // 👉 BOTÃO INSCRIÇÃO
  if (interaction.isButton() && interaction.customId === 'inscricao') {

    const modal = new ModalBuilder()
      .setCustomId('form_inscricao')
      .setTitle('Formulário');

    const nome = new TextInputBuilder()
      .setCustomId('nome')
      .setLabel('Nome | ID')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const row = new ActionRowBuilder().addComponents(nome);
    modal.addComponents(row);

    return interaction.showModal(modal);
  }

  // 📝 FORMULÁRIO
  if (interaction.isModalSubmit() && interaction.customId === 'form_inscricao') {

    const dados = interaction.fields.getTextInputValue('nome');

    const canal = await interaction.guild.channels.create({
      name: `inscricao-${interaction.user.username}`,
      type: ChannelType.GuildText,
      parent: CATEGORY_ID,
      permissionOverwrites: [
        {
          id: interaction.guild.id,
          deny: [PermissionsBitField.Flags.ViewChannel]
        },
        {
          id: interaction.user.id,
          allow: [PermissionsBitField.Flags.ViewChannel]
        },
        {
          id: AVALIADOR_ROLE_ID,
          allow: [PermissionsBitField.Flags.ViewChannel]
        }
      ]
    });

    const embed = new EmbedBuilder()
      .setTitle('📋 Nova Inscrição')
      .setDescription(
        `Candidato: ${dados}\n\n` +
        'Preencha corretamente.\n' +
        '⚠️ **AVISO IMPORTANTE:**\n' +
        '• Caso seja reprovado espere 2 dias para tentar novamente.\n' +
        '• O limite de elites é de 20 pessoas atualmente.\n' +
        '• Aguarde o avaliador.'
      );

    const aprovar = new ButtonBuilder()
      .setCustomId(`aprovar_${interaction.user.id}_${dados}`)
      .setLabel('Aprovar')
      .setStyle(ButtonStyle.Success);

    const reprovar = new ButtonBuilder()
      .setCustomId(`reprovar_${interaction.user.id}_${dados}`)
      .setLabel('Reprovar')
      .setStyle(ButtonStyle.Danger);

    const row = new ActionRowBuilder().addComponents(aprovar, reprovar);

    await canal.send({ embeds: [embed], components: [row] });

    await interaction.reply({ content: '✅ Inscrição enviada!', ephemeral: true });
  }

  // ✅ APROVAR / ❌ REPROVAR
  if (interaction.isButton()) {

    if (!interaction.member.roles.cache.has(AVALIADOR_ROLE_ID)) {
      return interaction.reply({ content: '❌ Você não é avaliador!', ephemeral: true });
    }

    const [acao, userId, ...rest] = interaction.customId.split('_');
    const dados = rest.join('_');

    // ================= APROVAR =================
    if (acao === 'aprovar') {

      // 👉 adicionar cargo
      const membro = await interaction.guild.members.fetch(userId).catch(() => null);

      if (membro) {
        await membro.roles.add(CARGO_APROVADO_ID).catch(() => {});
      }

      // 👉 mandar no canal público
      const canalPublico = await interaction.guild.channels.fetch(CANAL_PUBLICO_ID).catch(() => null);

      if (canalPublico) {
        canalPublico.send(`🎉 ${dados} foi aprovado na Elite AstroZ.`);
      }

      await interaction.reply({ content: '✅ Aprovado!', ephemeral: true });

      // 👉 deletar canal
      setTimeout(() => {
        if (interaction.channel.deletable) {
          interaction.channel.delete().catch(() => {});
        }
      }, 3000);
    }

    // ================= REPROVAR =================
    if (acao === 'reprovar') {

      const user = await client.users.fetch(userId).catch(() => null);

      if (user) {
        user.send(`❌ Você foi reprovado pelo avaliador ${interaction.user.tag}`).catch(() => {});
      }

      await interaction.reply({ content: '❌ Reprovado.', ephemeral: true });

      setTimeout(() => {
        if (interaction.channel.deletable) {
          interaction.channel.delete().catch(() => {});
        }
      }, 3000);
    }
  }
});

client.login(process.env.TOKEN);
