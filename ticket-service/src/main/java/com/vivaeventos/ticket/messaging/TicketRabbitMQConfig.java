package com.vivaeventos.ticket.messaging;

import org.springframework.amqp.core.*;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class TicketRabbitMQConfig {

    public static final String EXCHANGE = "vivaeventos.exchange";
    public static final String ORDER_CONFIRMED_QUEUE = "ticket.order.confirmed.queue";
    public static final String ROUTING_ORDER_CONFIRMED = "order.confirmed";
    public static final String ROUTING_TICKET_GENERATED = "ticket.generated";

    @Bean
    public TopicExchange exchange() {
        return new TopicExchange(EXCHANGE);
    }

    @Bean
    public Queue orderConfirmedQueue() {
        return new Queue(ORDER_CONFIRMED_QUEUE, true);
    }

    @Bean
    public Binding orderConfirmedBinding(Queue orderConfirmedQueue, TopicExchange exchange) {
        return BindingBuilder.bind(orderConfirmedQueue).to(exchange).with(ROUTING_ORDER_CONFIRMED);
    }

    @Bean
    public MessageConverter jsonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }

    @Bean
    public RabbitTemplate rabbitTemplate(ConnectionFactory connectionFactory) {
        RabbitTemplate template = new RabbitTemplate(connectionFactory);
        template.setMessageConverter(jsonMessageConverter());
        return template;
    }
}
