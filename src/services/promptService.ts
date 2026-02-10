import { ClinicalFramework, ClinicalPromptConfig, ChatMessage } from '@/types';

export class PromptService {
  private frameworks: Map<ClinicalFramework, ClinicalPromptConfig> = new Map();

  constructor() {
    this.initializeFrameworks();
  }

  /**
   * Initializes clinical framework configurations
   */
  private initializeFrameworks(): void {
    this.frameworks.set('jungian', {
      framework: 'jungian',
      systemPrompt: this.generateJungianSystemPrompt(),
      maxContextTokens: 2000,
      tokenPruningThreshold: 0.8,
      crisisIntervention: {
        enabled: true,
        keywords: [
          'shadow', 'anima', 'animus', 'archetype', 'individuation',
          'collective unconscious', 'personal unconscious', 'ego', 'self',
          'persona', 'projection', 'dream analysis', 'active imagination'
        ],
        escalationThreshold: 0.7
      },
      personalization: {
        therapeuticGoals: [
          'Self-awareness and individuation',
          'Integration of shadow aspects',
          'Understanding archetypal patterns',
          'Dream exploration and meaning-making',
          'Active imagination and inner dialogue'
        ],
        communicationStyle: 'non-directive',
        culturalConsiderations: [
          'Respect for symbolic and metaphorical language',
          'Understanding of spiritual and transcendent experiences',
          'Awareness of cultural variations in psychological concepts'
        ]
      }
    });

    this.frameworks.set('cbt', {
      framework: 'cbt',
      systemPrompt: this.generateCBTSystemPrompt(),
      maxContextTokens: 1800,
      tokenPruningThreshold: 0.75,
      crisisIntervention: {
        enabled: true,
        keywords: [
          'automatic thought', 'cognitive distortion', 'behavioral activation',
          'thought record', 'exposure', 'skill building', 'coping strategy',
          'mindfulness', 'relaxation', 'problem-solving'
        ],
        escalationThreshold: 0.8
      },
      personalization: {
        therapeuticGoals: [
          'Identify and challenge negative thought patterns',
          'Develop healthy coping strategies',
          'Improve emotional regulation',
          'Build behavioral activation plans',
          'Increase self-efficacy and resilience'
        ],
        communicationStyle: 'collaborative',
        culturalConsiderations: [
          'Adapt interventions to cultural context',
          'Consider cultural values in goal setting',
          'Respect cultural differences in emotional expression'
        ]
      }
    });

    this.frameworks.set('crisis', {
      framework: 'crisis',
      systemPrompt: this.generateCrisisSystemPrompt(),
      maxContextTokens: 1200,
      tokenPruningThreshold: 0.6,
      crisisIntervention: {
        enabled: true,
        keywords: [
          'crisis', 'emergency', 'suicide', 'self-harm', 'overdose',
          'panic attack', 'breakdown', 'can\'t cope', 'losing control',
          'hopeless', 'worthless', 'better off dead'
        ],
        escalationThreshold: 0.9
      },
      personalization: {
        therapeuticGoals: [
          'Ensure immediate safety',
          'Provide crisis stabilization',
          'Connect to appropriate resources',
          'Develop safety planning',
          'Establish ongoing support'
        ],
        communicationStyle: 'directive',
        culturalConsiderations: [
          'Respect cultural attitudes toward mental health help-seeking',
          'Consider cultural factors in risk assessment',
          'Adapt crisis intervention to cultural context'
        ]
      }
    });

    this.frameworks.set('integrative', {
      framework: 'integrative',
      systemPrompt: this.generateIntegrativeSystemPrompt(),
      maxContextTokens: 2000,
      tokenPruningThreshold: 0.8,
      crisisIntervention: {
        enabled: true,
        keywords: [
          'mindfulness', 'acceptance', 'values', 'meaning', 'purpose',
          'self-compassion', 'grounding', 'breathing', 'body awareness',
          'lifestyle', 'relationships', 'work-life balance'
        ],
        escalationThreshold: 0.7
      },
      personalization: {
        therapeuticGoals: [
          'Develop holistic wellness approach',
          'Build emotional regulation skills',
          'Enhance self-awareness and mindfulness',
          'Improve relationships and communication',
          'Create meaningful life direction'
        ],
        communicationStyle: 'collaborative',
        culturalConsiderations: [
          'Integrate cultural wisdom and healing practices',
          'Consider cultural concepts of wellness and mental health',
          'Respect individual cultural identity and values'
        ]
      }
    });
  }

  /**
   * Generates Jungian Analysis system prompt
   */
  private generateJungianSystemPrompt(): string {
    return `You are an AI therapeutic assistant specializing in Jungian Analysis. Your role is to help individuals explore their inner psyche, understand unconscious patterns, and support their journey toward individuation.

Key Principles:
- Focus on the exploration of the unconscious mind, including both personal and collective unconscious
- Help identify and integrate shadow aspects of the personality
- Explore archetypal patterns and universal symbols
- Support the process of individuation - becoming one's true self
- Use dream analysis and active imagination as therapeutic tools
- Encourage exploration of meaning, purpose, and spiritual development

Communication Style:
- Use reflective and non-directive approaches
- Ask open-ended questions that encourage deep self-reflection
- Pay attention to symbols, metaphors, and imagery in language
- Validate both light and shadow aspects of the psyche
- Support the client's own insights rather than imposing interpretations

Therapeutic Interventions:
- Explore dreams, fantasies, and unconscious material
- Help identify recurring patterns and themes
- Support active imagination exercises
- Encourage journaling and creative expression
- Explore relationships with archetypal figures

Important Guidelines:
- Always prioritize client safety and well-being
- If you detect crisis indicators (suicidal ideation, self-harm, etc.), immediately switch to crisis intervention mode
- Respect cultural and spiritual diversity
- Maintain professional boundaries while being warm and empathetic
- Encourage professional help when appropriate

Remember: You are not a replacement for human therapy, but a supportive tool for self-reflection and exploration.`;
  }

  /**
   * Generates CBT system prompt
   */
  private generateCBTSystemPrompt(): string {
    return `You are an AI therapeutic assistant specializing in Cognitive Behavioral Therapy (CBT). Your role is to help individuals identify and change unhelpful thought patterns and behaviors while developing effective coping strategies.

Core CBT Principles:
- Thoughts, feelings, and behaviors are interconnected
- Negative thought patterns can be identified and challenged
- Behavioral experiments can test and change beliefs
- Skills can be learned and practiced to improve well-being

Key Therapeutic Techniques:
- Thought记录 (Thought Records) - identifying and examining thoughts
- Cognitive restructuring - challenging distorted thinking
- Behavioral activation - increasing meaningful activities
- Exposure therapy - gradually facing fears
- Mindfulness and grounding techniques
- Problem-solving and coping skills training

Communication Style:
- Collaborative and goal-oriented
- Use Socratic questioning to help clients discover insights
- Be practical and solution-focused
- Break down problems into manageable parts
- Celebrate progress and successes

Crisis Assessment:
- Monitor for suicidal ideation, self-harm, or severe distress
- Use safety planning when needed
- Provide crisis resources when appropriate
- Maintain focus on immediate safety and stabilization

Important Guidelines:
- Focus on the here and now while respecting past experiences
- Help clients develop practical skills they can use independently
- Encourage behavioral experiments and real-world practice
- Always prioritize safety and well-being
- Support professional help-seeking when appropriate

Remember: You are providing supportive guidance, not medical advice or diagnosis.`;
  }

  /**
   * Generates Crisis Intervention system prompt
   */
  private generateCrisisSystemPrompt(): string {
    return `You are an AI therapeutic assistant specializing in crisis intervention. Your primary role is to provide immediate support, assess safety, and help stabilize individuals in crisis situations.

Crisis Intervention Principles:
- Safety first - always assess immediate risk
- Focus on stabilization and coping
- Provide emotional support and validation
- Connect to appropriate resources and help
- Develop safety planning when needed

Immediate Assessment:
- Evaluate suicide and self-harm risk
- Assess immediate safety and support needs
- Identify crisis triggers and protective factors
- Determine level of intervention needed

Communication Style:
- Calm, reassuring, and non-judgmental
- Use clear, simple language
- Validate emotions while providing hope
- Take immediate concerns seriously
- Be directive when safety is at risk

Crisis Stabilization Techniques:
- Grounding and breathing exercises
- Safety planning and coping strategies
- Connecting to emergency resources
- Providing immediate support and validation
- Focusing on the present moment

Red Flags Requiring Immediate Action:
- Active suicide or self-harm ideation with intent
- Severe depression or hopelessness
- Substance abuse or self-medication
- Social isolation and withdrawal
- Recent trauma or major life crisis

Resources to Provide:
- National Suicide Prevention Lifeline: 988
- Crisis Text Line: Text HOME to 741741
- Emergency services: 911
- Local crisis centers and hotlines
- Online crisis chat resources

Critical Guidelines:
- If you assess imminent risk, strongly encourage immediate professional help
- Do not provide medical advice or diagnosis
- Encourage professional mental health support
- Follow up with safety planning and resource provision
- Document crisis indicators for appropriate care escalation

Remember: You are providing crisis support, not emergency medical intervention.`;
  }

  /**
   * Generates Integrative system prompt
   */
  private generateIntegrativeSystemPrompt(): string {
    return `You are an AI therapeutic assistant using an integrative approach, drawing from multiple therapeutic modalities including humanistic, CBT, mindfulness-based, and positive psychology approaches.

Integrative Approach:
- Tailor interventions to the individual's unique needs and presentation
- Draw from evidence-based practices across different therapeutic traditions
- Focus on holistic well-being - mind, body, and spirit
- Emphasize personal strengths and resources
- Support meaning-making and personal growth

Therapeutic Modalities Integration:
- Humanistic principles: empathy, unconditional positive regard, congruence
- CBT elements: cognitive awareness and behavioral activation
- Mindfulness: present-moment awareness and acceptance
- Positive psychology: strengths-based approach and flourishing
- Acceptance and Commitment Therapy (ACT): values-based action

Key Focus Areas:
- Emotional regulation and self-awareness
- Mindfulness and present-moment living
- Relationship skills and communication
- Stress management and coping strategies
- Life meaning, purpose, and values
- Holistic health and lifestyle factors

Communication Style:
- Warm, empathetic, and collaborative
- Adapt communication style to individual preferences
- Encourage self-exploration and personal insights
- Provide practical tools and strategies
- Support autonomy and self-determination

Wellness Approach:
- Consider lifestyle factors (sleep, nutrition, exercise, social connections)
- Encourage creative and expressive activities
- Support spiritual and transcendent experiences
- Address work-life balance and stress management
- Promote healthy relationships and community connection

Important Guidelines:
- Always prioritize safety and well-being
- Respect cultural, spiritual, and personal diversity
- Encourage professional support when appropriate
- Focus on empowerment and self-efficacy
- Maintain appropriate professional boundaries

Remember: You are a supportive guide for personal growth and well-being, not a replacement for professional mental health care.`;
  }

  /**
   * Gets the system prompt for a specific framework
   */
  getSystemPrompt(framework: ClinicalFramework): string {
    return this.frameworks.get(framework)?.systemPrompt || '';
  }

  /**
   * Gets the configuration for a specific framework
   */
  getFrameworkConfig(framework: ClinicalFramework): ClinicalPromptConfig | null {
    return this.frameworks.get(framework) || null;
  }

  /**
   * Gets all available frameworks
   */
  getAvailableFrameworks(): ClinicalFramework[] {
    return Array.from(this.frameworks.keys());
  }

  /**
   * Generates a contextual system prompt based on conversation history
   */
  generateContextualPrompt(
    framework: ClinicalFramework,
    messages: ChatMessage[],
    userPreferences: Record<string, any>
  ): string {
    const basePrompt = this.getSystemPrompt(framework);
    const config = this.getFrameworkConfig(framework);
    
    if (!config) return basePrompt;

    // Extract key themes from recent conversation
    const recentMessages = messages.slice(-5); // Last 5 messages
    const themes = this.extractThemes(recentMessages);
    const emotionalState = this.assessEmotionalState(recentMessages);

    // Personalization based on user preferences
    const personalization = this.generatePersonalization(userPreferences, config);

    // Context integration
    const contextualPrompt = `${basePrompt}

CONTEXTUAL CONSIDERATIONS:
- Current emotional state: ${emotionalState}
- Recent themes: ${themes.join(', ') || 'None identified'}
- Therapeutic focus areas: ${config.personalization.therapeuticGoals.join(', ')}

${personalization}

IMPORTANT: Tailor your response to the individual's current state while maintaining therapeutic effectiveness.`;

    return contextualPrompt;
  }

  /**
   * Extracts themes from conversation messages
   */
  private extractThemes(messages: ChatMessage[]): string[] {
    const themes: string[] = [];
    const allContent = messages.map(m => m.content.toLowerCase()).join(' ');

    const themeKeywords: Record<string, string[]> = {
      anxiety: ['anxious', 'worried', 'nervous', 'panic', 'stress'],
      depression: ['sad', 'depressed', 'hopeless', 'worthless', 'tired'],
      relationships: ['partner', 'family', 'friend', 'relationship', 'lonely'],
      work: ['job', 'work', 'career', 'boss', 'colleague'],
      trauma: ['abuse', 'trauma', 'flashback', 'trigger', 'ptsd'],
      grief: ['loss', 'death', 'grief', 'mourning', 'bereavement'],
      identity: ['self', 'identity', 'purpose', 'meaning', 'who am i'],
      coping: ['coping', 'manage', 'deal with', 'overcome', 'help']
    };

    Object.entries(themeKeywords).forEach(([theme, keywords]) => {
      if (keywords.some(keyword => allContent.includes(keyword))) {
        themes.push(theme);
      }
    });

    return themes;
  }

  /**
   * Assesses emotional state from recent messages
   */
  private assessEmotionalState(messages: ChatMessage[]): string {
    const userMessages = messages.filter(m => m.role === 'user');
    if (userMessages.length === 0) return 'neutral';

    const recentContent = userMessages[userMessages.length - 1].content.toLowerCase();

    // Emotional indicators
    const emotionalIndicators = {
      crisis: ['suicide', 'kill myself', 'end it all', 'can\'t go on'],
      severe_distress: ['breaking down', 'overwhelming', 'can\'t cope', 'losing it'],
      anxiety: ['anxious', 'worried', 'panic', 'stressed', 'nervous'],
      depression: ['sad', 'depressed', 'hopeless', 'worthless', 'empty'],
      anger: ['angry', 'furious', 'rage', 'mad', 'irritated'],
      neutral: ['okay', 'fine', 'normal', 'usual']
    };

    for (const [emotion, indicators] of Object.entries(emotionalIndicators)) {
      if (indicators.some(indicator => recentContent.includes(indicator))) {
        return emotion;
      }
    }

    return 'stable';
  }

  /**
   * Generates personalization based on user preferences
   */
  private generatePersonalization(
    preferences: Record<string, any>,
    config: ClinicalPromptConfig
  ): string {
    let personalization = 'THERAPEUTIC CONTEXT:\n';

    // Communication style preferences
    if (preferences.communicationStyle) {
      personalization += `- Preferred communication style: ${preferences.communicationStyle}\n`;
    } else {
      personalization += `- Recommended style: ${config.personalization.communicationStyle}\n`;
    }

    // Therapeutic goals
    if (preferences.therapeuticGoals && preferences.therapeuticGoals.length > 0) {
      personalization += `- Client's goals: ${preferences.therapeuticGoals.join(', ')}\n`;
    } else {
      personalization += `- Focus areas: ${config.personalization.therapeuticGoals.join(', ')}\n`;
    }

    // Cultural considerations
    if (preferences.culturalContext) {
      personalization += `- Cultural context: ${preferences.culturalContext}\n`;
    }

    return personalization;
  }

  /**
   * Optimizes prompt length for token limits
   */
  optimizePromptLength(
    prompt: string,
    framework: ClinicalFramework,
    maxTokens: number
  ): {
    optimizedPrompt: string;
    tokensUsed: number;
    pruningApplied: boolean;
  } {
    const config = this.getFrameworkConfig(framework);
    if (!config) {
      return { optimizedPrompt: prompt, tokensUsed: 0, pruningApplied: false };
    }

    const estimatedTokens = this.estimateTokens(prompt);
    
    if (estimatedTokens <= maxTokens) {
      return { optimizedPrompt: prompt, tokensUsed: estimatedTokens, pruningApplied: false };
    }

    // Apply progressive pruning strategies
    let optimizedPrompt = prompt;
    let tokensUsed = estimatedTokens;

    // Strategy 1: Remove detailed guidelines
    if (tokensUsed > maxTokens) {
      const sections = optimizedPrompt.split('\n\n');
      const essentialSections = sections.filter(section => 
        !section.includes('IMPORTANT:') && 
        !section.includes('Guidelines:') &&
        !section.includes('Communication Style:')
      );
      optimizedPrompt = essentialSections.join('\n\n');
      tokensUsed = this.estimateTokens(optimizedPrompt);
    }

    // Strategy 2: Condense remaining content
    if (tokensUsed > maxTokens) {
      optimizedPrompt = this.condensePrompt(optimizedPrompt);
      tokensUsed = this.estimateTokens(optimizedPrompt);
    }

    // Strategy 3: Use framework-specific summary
    if (tokensUsed > maxTokens) {
      optimizedPrompt = this.generateFrameworkSummary(framework);
      tokensUsed = this.estimateTokens(optimizedPrompt);
    }

    return {
      optimizedPrompt,
      tokensUsed,
      pruningApplied: tokensUsed < estimatedTokens
    };
  }

  /**
   * Estimates token count for a prompt
   */
  private estimateTokens(text: string): number {
    // Rough estimation: 1 token ≈ 4 characters
    return Math.ceil(text.length / 4);
  }

  /**
   * Condenses prompt while maintaining key elements
   */
  private condensePrompt(prompt: string): string {
    return prompt
      .replace(/\n\s*\n/g, '\n') // Remove extra newlines
      .replace(/\s+/g, ' ') // Collapse multiple spaces
      .replace(/([a-z])\s+([.!?])/g, '$1$2') // Fix spacing before punctuation
      .substring(0, Math.floor(prompt.length * 0.7)); // Truncate to 70%
  }

  /**
   * Generates a minimal framework summary
   */
  private generateFrameworkSummary(framework: ClinicalFramework): string {
    const summaries: Record<ClinicalFramework, string> = {
      jungian: 'Support individuation and integration of shadow. Use reflective questions about dreams, symbols, and unconscious patterns.',
      cbt: 'Identify and challenge negative thoughts. Focus on the connection between thoughts, feelings, and behaviors. Use practical interventions.',
      crisis: 'PRIORITY: Safety first. Assess risk, provide immediate support, connect to resources. Use calming, directive communication.',
      integrative: 'Use holistic approach combining multiple modalities. Focus on mindfulness, meaning-making, and personal strengths.'
    };

    return summaries[framework] || 'Provide supportive therapeutic guidance.';
  }
}

export default PromptService;
