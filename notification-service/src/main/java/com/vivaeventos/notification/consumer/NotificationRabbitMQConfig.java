package com.vivaeventos.notification.consumer;

import org.springframework.amqp.core.*;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class NotificationRabbitMQConfig {

    public static final String EXCHANGE = "vivaeventos.exchange";
    public static final String NOTIFICATION_TICKET_QUEUE = "notification.ticket.generated.queue";
    public static final String ROUTING_TICKET_GENERATED = "ticket.generated";

    @Bean
    public TopicExchange exchange() {
        return new TopicExchange(EXCHANGE);
    }

    @Bean
    public Queue notificationTicketQueue() {
        return new Queue(NOTIFICATION_TICKET_QUEUE, true);
    }

    @Bean
    public Binding notificationTicketBinding(Queue notificationTicketQueue, TopicExchange exchange) {
        return BindingBuilder.bind(notificationTicketQueue).to(exchange).with(ROUTING_TICKET_GENERATED);
    }

    @Bean
    public MessageConverter jsonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}
