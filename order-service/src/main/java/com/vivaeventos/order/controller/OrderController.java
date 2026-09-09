package com.vivaeventos.order.controller;

import com.vivaeventos.common.dto.ApiResponse;
import com.vivaeventos.order.dto.CreateOrderRequest;
import com.vivaeventos.order.entity.Order;
import com.vivaeventos.order.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    public ResponseEntity<ApiResponse<Order>> createOrder(@Valid @RequestBody CreateOrderRequest request) {
        Order created = orderService.createOrder(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created, "Orden generada exitosamente. Dispone de 15 minutos para efectuar el pago."));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Order>> getOrderById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(orderService.getOrderById(id)));
    }

    @GetMapping("/buyer/{buyerId}")
    public ResponseEntity<ApiResponse<List<Order>>> getBuyerOrders(@PathVariable Long buyerId) {
        return ResponseEntity.ok(ApiResponse.ok(orderService.getOrdersByBuyer(buyerId)));
    }
}
