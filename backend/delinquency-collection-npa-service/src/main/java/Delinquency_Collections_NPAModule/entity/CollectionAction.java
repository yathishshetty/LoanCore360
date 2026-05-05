package Delinquency_Collections_NPAModule.entity;

import Delinquency_Collections_NPAModule.enums.ActionType;
import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "collection_actions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CollectionAction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long actionId;

    @Column(nullable = false)
    private Long loanAccountId;

    @Enumerated(EnumType.STRING)
    private ActionType actionType; // Call, Visit, Email, Notice

    @Column(length = 1000)
    private String notes;

    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime actionDate;
}
